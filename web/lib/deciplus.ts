/* ------------------------------------------------------------------
   Client SERVEUR de l'API partenaires Deciplus (logiciel du club).
   Spécification : https://api.deciplus.pro/public/partners-api-swagger.yaml
   (version 2.0.0, relue le 10/12/2026).

   - Authentification : POST /authenticate { clientId, clientSecret,
     domain, zoneId } -> JWT valable 24 h, envoyé dans l'en-tête
     `x-access-token`. Renouvellement par PUT /refresh-token, ou
     automatiquement : chaque réponse peut renvoyer un nouveau
     `x-access-token`, que l'on récupère au passage.
   - Limite : 120 requêtes par minute (429 + Retry-After).
   - Mode démonstration : tant que les variables d'environnement ne
     sont pas toutes posées, modeDemo() vaut true et aucune fonction
     d'écriture ne doit être appelée (la route le vérifie).

   SÉCURITÉ : ce module ne doit jamais être importé par un composant
   client (il lit le secret partenaire). « server-only » fait échouer
   le build si cela arrive. Aucun IBAN ni donnée personnelle n'est
   écrit dans les journaux : on ne journalise que la route et le statut.
   ------------------------------------------------------------------ */

import "server-only";

/* ---------- Configuration ---------- */

type Config = {
  url: string;
  clientId: string;
  clientSecret: string;
  domain: string;
  zoneId: number;
  categoryId: number;
  onboarding: "none" | "auto" | "custom";
};

/** Lit la configuration ; null si une variable obligatoire manque. */
function lireConfig(): Config | null {
  const e = process.env;
  const zoneId = Number(e.DECIPLUS_ZONE_ID);
  const categoryId = Number(e.DECIPLUS_CATEGORY_ID);
  if (!e.DECIPLUS_API_URL || !e.DECIPLUS_CLIENT_ID || !e.DECIPLUS_CLIENT_SECRET || !e.DECIPLUS_DOMAIN) return null;
  if (!Number.isInteger(zoneId) || zoneId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0) return null;
  const onboarding = e.DECIPLUS_ONBOARDING === "auto" || e.DECIPLUS_ONBOARDING === "custom" ? e.DECIPLUS_ONBOARDING : "none";
  return {
    url: e.DECIPLUS_API_URL.replace(/\/+$/, ""),
    clientId: e.DECIPLUS_CLIENT_ID,
    clientSecret: e.DECIPLUS_CLIENT_SECRET,
    domain: e.DECIPLUS_DOMAIN,
    zoneId,
    categoryId,
    onboarding,
  };
}

/** Vrai tant que la configuration Deciplus est incomplète : tout reste en démonstration. */
export function modeDemo(): boolean {
  return lireConfig() === null;
}

function config(): Config {
  const c = lireConfig();
  if (!c) throw new ErreurDeciplus("configuration", 0, "Configuration Deciplus incomplète.");
  return c;
}

/* ---------- Erreurs ---------- */

/** Erreur d'appel Deciplus : `route` et `statut` seulement, jamais le corps
    de la requête (il peut contenir un IBAN ou des données personnelles). */
export class ErreurDeciplus extends Error {
  constructor(public route: string, public statut: number, message: string) {
    super(message);
    this.name = "ErreurDeciplus";
  }
}

/* ---------- Jeton (cache mémoire de l'instance serveur) ---------- */

let jeton: { valeur: string; expireA: number } | null = null;
/** Évite plusieurs authentifications simultanées au démarrage d'une instance. */
let jetonEnCours: Promise<string> | null = null;

const MARGE_RENOUVELLEMENT = 60 * 60 * 1000; // on renouvelle 1 h avant l'expiration

/** Date d'expiration (ms) lue dans la claim `exp` du JWT ; à défaut, maintenant + 24 h. */
function expirationJwt(jwt: string): number {
  try {
    const charge = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8")) as { exp?: number };
    if (typeof charge.exp === "number") return charge.exp * 1000;
  } catch {}
  return Date.now() + 24 * 60 * 60 * 1000;
}

function memoriserJeton(valeur: string) {
  jeton = { valeur, expireA: expirationJwt(valeur) };
}

async function authentifier(): Promise<string> {
  const c = config();
  const rep = await fetch(`${c.url}/authenticate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ clientId: c.clientId, clientSecret: c.clientSecret, domain: c.domain, zoneId: c.zoneId }),
    cache: "no-store",
  });
  if (!rep.ok) throw new ErreurDeciplus("/authenticate", rep.status, "Authentification Deciplus refusée.");
  const corps = (await rep.json()) as { token?: string };
  const valeur = corps.token || rep.headers.get("x-access-token");
  if (!valeur) throw new ErreurDeciplus("/authenticate", rep.status, "Réponse d'authentification sans jeton.");
  memoriserJeton(valeur);
  return valeur;
}

/** PUT /refresh-token : nouveau JWT sans renvoyer le secret. Null en cas d'échec. */
async function renouveler(actuel: string): Promise<string | null> {
  try {
    const rep = await fetch(`${config().url}/refresh-token`, {
      method: "PUT",
      headers: { "x-access-token": actuel, Accept: "application/json" },
      cache: "no-store",
    });
    if (!rep.ok) return null;
    const corps = (await rep.json()) as { response?: { token?: string } };
    const valeur = corps.response?.token;
    if (!valeur) return null;
    memoriserJeton(valeur);
    return valeur;
  } catch {
    return null;
  }
}

/** Renvoie un jeton valide : cache, puis renouvellement, puis authentification complète. */
async function jetonValide(forcer = false): Promise<string> {
  if (!forcer && jeton && jeton.expireA - Date.now() > MARGE_RENOUVELLEMENT) return jeton.valeur;
  if (jetonEnCours) return jetonEnCours;
  jetonEnCours = (async () => {
    try {
      if (!forcer && jeton && jeton.expireA > Date.now()) {
        const neuf = await renouveler(jeton.valeur);
        if (neuf) return neuf;
      }
      return await authentifier();
    } finally {
      jetonEnCours = null;
    }
  })();
  return jetonEnCours;
}

/* ---------- Appel générique ---------- */

type Options = {
  methode?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  json?: unknown;
  formulaire?: FormData;
  /** Statuts métier à renvoyer tels quels au lieu de lever une erreur. */
  statutsAcceptes?: number[];
};

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Appel authentifié. Réessaie une fois sur 401 (jeton périmé) et une fois sur 429. */
async function appel<T>(route: string, o: Options = {}, essai = 0): Promise<{ statut: number; corps: T }> {
  const c = config();
  const valeur = await jetonValide(essai > 0 && essai < 2);
  const headers: Record<string, string> = { "x-access-token": valeur, Accept: "application/json" };
  let body: BodyInit | undefined;
  if (o.formulaire) body = o.formulaire; // fetch pose lui-même le Content-Type multipart
  else if (o.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(o.json);
  }

  const rep = await fetch(`${c.url}${route}`, { method: o.methode ?? "GET", headers, body, cache: "no-store" });

  // Renouvellement automatique : Deciplus renvoie parfois un nouveau jeton en en-tête.
  const neuf = rep.headers.get("x-access-token");
  if (neuf && neuf !== valeur) memoriserJeton(neuf);

  const nomRoute = route.split("?")[0].replace(/\/\d+/g, "/{id}").replace(/\/mandates\/[^/]+/, "/mandates/{rum}").replace(/\/carts\/[^/]+\/checkout/, "/carts/{uid}/checkout");

  if (rep.status === 429 && essai < 2) {
    const delai = Math.min(Number(rep.headers.get("Retry-After")) || 2, 10);
    await attendre(delai * 1000);
    return appel<T>(route, o, 2);
  }
  if (rep.status === 401 && essai === 0) return appel<T>(route, o, 1);

  const texteBrut = await rep.text();
  let corps: unknown = texteBrut;
  try {
    corps = texteBrut ? JSON.parse(texteBrut) : null;
  } catch {}

  if (!rep.ok && !(o.statutsAcceptes ?? []).includes(rep.status)) {
    console.error(`[deciplus] ${o.methode ?? "GET"} ${nomRoute} -> ${rep.status}`);
    throw new ErreurDeciplus(nomRoute, rep.status, `Deciplus a répondu ${rep.status} sur ${nomRoute}.`);
  }
  return { statut: rep.status, corps: corps as T };
}

/* ---------- Types utiles (sous-ensemble du swagger) ---------- */

export type ProduitDeciplus = {
  id: number;
  name: string;
  type?: string;
  totalPrice?: number;
  vatRate?: number;
  scheduleCount?: number;
  schedulePeriodType?: string;
  schedulePeriodUnit?: number;
  validityPeriodType?: string;
  validityPeriodUnit?: number;
  isRenewable?: boolean;
  enableForOnlineShop?: boolean;
  minAgeToBuy?: number | null;
  registrationFees?: { enabled: boolean; amount: number };
};
export type CategorieDeciplus = { id: string | number; title: string; items: ProduitDeciplus[] };
export type NoeudProduitDeciplus = { id: number; parentId: number | null; title: string; children: NoeudProduitDeciplus[]; items: ProduitDeciplus[] };

type ReponseMembre = { id: number; onboardingLink?: string };
type ReponseRib = { rum: string; id?: number };
type ReponseSignatureMandat = { rum: string; signed: boolean; signedAt: string; documentURL: string[] };
type ReponsePanier = {
  cartId: number;
  uid?: string;
  totalPrice?: { total?: number; net?: number; tax?: number };
  payments?: { immediate?: { mode?: string; amount?: number }; schedules?: { date: string; mode: string; amount: number }[] };
};

/** Traçabilité de la signature en ligne (CGV sécurisées V2 et mandats). */
export type TraceSignature = {
  /** URL de la page où le visiteur a signé. */
  url: string;
  /** User-agent et langue du navigateur. */
  navigateur: string;
};

/* ---------- Données du membre ---------- */

export type NouveauMembre = {
  prenom: string;
  nom: string;
  /** AAAA-MM-JJ */
  naissance: string;
  email: string;
  portable: string;
  adresse: string;
  cp: string;
  ville: string;
  newsletter: boolean;
  /** Note interne visible à l'accueil (parrainage, accès, représentant...). */
  noteAccueil?: string;
  /** Profession, rangée dans un critère libre si le club en a dédié un. */
  profession?: string;
};

/** Téléphone au format national compact : +33 6 12... -> 0612... */
const telNational = (t: string) => t.replace(/[\s.-]/g, "").replace(/^\+33/, "0");

/* ---------- Fonctions métier ---------- */

/** POST /members : crée la fiche adhérent. Renvoie son identifiant.
    406 = doublon (nom + prénom + date de naissance déjà connus). */
export async function creerMembre(m: NouveauMembre): Promise<{ id: number } | { doublon: true }> {
  const c = config();
  const champProfession = process.env.DECIPLUS_JCRIT_PROFESSION; // ex. "jcrit3", facultatif
  const corps: Record<string, unknown> = {
    firstName: m.prenom,
    lastName: m.nom,
    birthdate: m.naissance,
    categoryId: c.categoryId,
    email: m.email,
    cellphoneNumber: telNational(m.portable),
    addressLine1: m.adresse,
    postalCode: m.cp,
    city: m.ville,
    country: "France",
    newsletter: m.newsletter ? "O" : "N",
    zoneId: c.zoneId,
    onboardingType: c.onboarding,
  };
  if (m.noteAccueil) corps.receptionInformation = m.noteAccueil;
  if (m.profession && champProfession && /^jcrit[1-5]$/.test(champProfession)) corps[champProfession] = m.profession;

  const r = await appel<ReponseMembre>("/members", { methode: "POST", json: corps, statutsAcceptes: [406] });
  if (r.statut === 406) return { doublon: true };
  return { id: r.corps.id };
}

/** PUT /members/{id}/photo. Deciplus exige un carré (1:1), 200 x 200 px minimum
    et 250 Ko au plus : la page doit recadrer et compresser avant l'envoi.
    Renvoie false si Deciplus refuse la photo (422), sans bloquer l'inscription. */
export async function mettrePhoto(membreId: number, dataUrl: string): Promise<boolean> {
  const r = await appel<{ message?: string }>(`/members/${membreId}/photo`, { methode: "PUT", json: { photo: dataUrl }, statutsAcceptes: [422] });
  return r.statut === 200;
}

/** POST /members/{id}/bank puis POST /mandates/{rum}/sign (signature tacite, source web).
    Renvoie le RUM et les liens du mandat signé (PDF généré par Deciplus). */
export async function ajouterRibEtSignerMandat(
  membreId: number,
  rib: { iban: string; bic: string; titulaire: string; adresse: string; cp: string; ville: string },
  trace: TraceSignature,
): Promise<{ rum: string; documents: string[] }> {
  const c = config();
  const banque = await appel<ReponseRib>(`/members/${membreId}/bank`, {
    methode: "POST",
    json: {
      iban: rib.iban.replace(/\s+/g, "").toUpperCase(),
      bic: rib.bic.replace(/\s+/g, "").toUpperCase(),
      memberName: rib.titulaire,
      addressLine1: rib.adresse,
      addressPostcode: rib.cp,
      addressTown: rib.ville.toUpperCase(),
      addressCountry: "FRANCE",
      zoneId: c.zoneId,
      // rum : laissé à Deciplus (généré automatiquement, suffixe du club ajouté).
    },
  });
  const rum = banque.corps.rum;
  if (!rum) throw new ErreurDeciplus("/members/{id}/bank", banque.statut, "RIB enregistré sans RUM.");

  const signe = await appel<ReponseSignatureMandat>(`/mandates/${encodeURIComponent(rum)}/sign`, {
    methode: "POST",
    json: {
      signatureType: "tacite",
      signatureTime: horodatage(),
      source: "web",
      webDetails: { url: trace.url, browserInfo: trace.navigateur },
    },
  });
  return { rum: signe.corps.rum || rum, documents: signe.corps.documentURL ?? [] };
}

/** Résultat du paiement à présenter au visiteur. */
export type ResultatPaiement =
  | { type: "redirection"; paiementUrl: string; cartId: number; montantImmediat: number }
  | { type: "accepte"; cartId: number; montantImmediat: number };

/** POST /cart (avec uid, signature tacite des CGV), puis :
    - s'il reste un montant à payer tout de suite : POST /web-payments, qui renvoie
      l'URL de la page de paiement CB du prestataire du club (Payline ou XplorPay),
      vers laquelle on redirige le visiteur ;
    - si le montant immédiat est nul : POST /carts/{uid}/checkout valide directement. */
export async function creerPanierEtPayer(p: {
  membreId: number;
  lignes: { productId: number; quantity: number }[];
  trace: TraceSignature;
  /** Page où revient le visiteur après le paiement. Une fonction reçoit le
      cartId, pour y joindre un jeton signé (lib/inscription-jeton.ts). */
  retourUrl: string | ((cartId: number) => string);
  /** Webhook appelé par Deciplus si le visiteur ne revient pas sur retourUrl. */
  notificationUrl: string | ((cartId: number) => string);
}): Promise<ResultatPaiement> {
  const c = config();
  const signature = { signatureType: "tacite", source: "web", webDetails: { url: p.trace.url, browserInfo: p.trace.navigateur } };

  const panier = await appel<ReponsePanier>("/cart", {
    methode: "POST",
    json: { memberId: p.membreId, items: p.lignes, zoneId: c.zoneId, uid: true, ...signature },
  });
  const { cartId, uid } = panier.corps;
  const montantImmediat = panier.corps.payments?.immediate?.amount ?? panier.corps.totalPrice?.total ?? 0;

  if (montantImmediat <= 0 && uid) {
    await appel(`/carts/${encodeURIComponent(uid)}/checkout`, { methode: "POST", json: { useCredit: false } });
    return { type: "accepte", cartId, montantImmediat: 0 };
  }

  const paiement = await appel<{ paymentURL?: string; message?: string }>("/web-payments", {
    methode: "POST",
    json: {
      memberId: p.membreId,
      cartId,
      returnURL: typeof p.retourUrl === "function" ? p.retourUrl(cartId) : p.retourUrl,
      notificationURL: typeof p.notificationUrl === "function" ? p.notificationUrl(cartId) : p.notificationUrl,
      sendReceiptByMail: true,
      ...signature,
    },
  });
  // 202 : paiement accepté d'office (montant nul côté prestataire).
  if (paiement.statut === 202 || !paiement.corps.paymentURL) return { type: "accepte", cartId, montantImmediat };
  return { type: "redirection", paiementUrl: paiement.corps.paymentURL, cartId, montantImmediat };
}

/* ---------- Après le paiement CB (retour et notification) ---------- */

/** Vente telle que la décrit GET /carts/{cartId} (sous-ensemble utile). */
export type VenteDeciplus = {
  cartId: number;
  memberId?: number;
  totalPrice?: number;
  invoiceId?: string;
  payments?: { paymentId?: number; amount?: number; paymentDate?: string }[];
};

/** GET /carts/{cartId} : état de la vente. `finalisee` vaut vrai dès qu'une
    facture ou un paiement est rattaché au panier (le swagger ne donne pas
    de champ « statut » explicite : c'est notre meilleur indice).
    Null si le panier est introuvable ou inaccessible (403, 404, 422). */
export async function lireVente(cartId: number): Promise<(VenteDeciplus & { finalisee: boolean }) | null> {
  const r = await appel<VenteDeciplus>(`/carts/${cartId}`, { statutsAcceptes: [403, 404, 422] });
  if (r.statut !== 200 || !r.corps) return null;
  const v = r.corps;
  return { ...v, finalisee: Boolean(v.invoiceId) || (v.payments?.length ?? 0) > 0 };
}

/** GET /members/{id} : prénom et e-mail, pour l'e-mail de bienvenue. Null si introuvable. */
export async function lireMembre(membreId: number): Promise<{ prenom: string; email: string } | null> {
  const r = await appel<{ firstName?: string; email?: string }>(`/members/${membreId}`, { statutsAcceptes: [403, 404] });
  if (r.statut !== 200 || !r.corps?.email) return null;
  return { prenom: r.corps.firstName ?? "", email: r.corps.email };
}

/** Résultat de transaction transmis à POST /carts/payment-result (schéma du swagger,
    tous les champs sont obligatoires sauf useCredit). */
export type ResultatTransaction = {
  cartId: number;
  isSuccess: boolean;
  /** Date ISO 8601 de la transaction. */
  dateTransaction: string;
  returnCode: string;
  returnMessage: string;
  transactionId: string;
  /** Montant en euros (ex. 95.5). */
  amount: number;
};

/** POST /carts/payment-result : valide le résultat d'un paiement et finalise la commande.
    ATTENTION : le swagger range cette route sous le droit « webpayment:external »
    (paiement encaissé par un prestataire du partenaire), alors que notre parcours
    passe par POST /web-payments (prestataire du club). Elle n'est appelée que si
    la vente n'est pas déjà finalisée côté Deciplus (voir la route de notification).
    Renvoie true si Deciplus a accepté (200). Les codes métier sont renvoyés sans
    lever d'erreur pour que le webhook puisse répondre proprement. */
export async function validerPaiement(t: ResultatTransaction): Promise<{ ok: boolean; statut: number }> {
  const r = await appel(`/carts/payment-result`, {
    methode: "POST",
    json: { ...t, useCredit: false },
    statutsAcceptes: [400, 403, 404, 409, 422],
  });
  return { ok: r.statut === 200, statut: r.statut };
}

/** POST /members/{id}/wallet : URL de la page du prestataire CB pour enregistrer
    une carte (empreinte à 0 €, par exemple pour le dépôt de garantie).
    Non branché dans le parcours par défaut : à activer si le club le confirme. */
export async function urlEnregistrementCarte(membreId: number, retourUrl: string): Promise<string> {
  const r = await appel<string | { url?: string }>(`/members/${membreId}/wallet`, { methode: "POST", json: { returnURL: retourUrl } });
  return typeof r.corps === "string" ? r.corps : r.corps?.url ?? "";
}

/** POST /members/{id}/documents (multipart : `file` + `document` en JSON).
    Dossiers autorisés : contrats, divers, mandats, echeancier. 406 = nom déjà pris. */
export async function deposerDocument(
  membreId: number,
  fichier: { nom: string; type: string; contenu: Uint8Array | string; description?: string; dossier?: "contrats" | "divers" | "mandats" | "echeancier" },
): Promise<void> {
  const f = new FormData();
  const octets = typeof fichier.contenu === "string" ? new TextEncoder().encode(fichier.contenu) : fichier.contenu;
  f.append("file", new Blob([octets as BlobPart], { type: fichier.type }), fichier.nom);
  f.append("document", JSON.stringify({ name: fichier.nom, description: fichier.description, folderName: fichier.dossier ?? "contrats" }));
  await appel(`/members/${membreId}/documents`, { methode: "POST", formulaire: f });
}

/** GET /zones/{zoneId}/terms-of-sale : CGV en ligne du club (texte ou HTML). Null en démonstration. */
export async function lireCgv(): Promise<string | null> {
  if (modeDemo()) return null;
  const r = await appel<{ id: number; termsOfSale?: string }>(`/zones/${config().zoneId}/terms-of-sale`);
  return r.corps.termsOfSale ?? null;
}

/** GET /products et GET /product-nodes : catalogue en ligne, pour remplir
    lib/deciplus-correspondance.ts. Null en démonstration. */
export async function lireCatalogue(): Promise<{ categories: CategorieDeciplus[]; noeuds: NoeudProduitDeciplus[] } | null> {
  if (modeDemo()) return null;
  const z = config().zoneId;
  const [produits, noeuds] = await Promise.all([
    appel<{ response: CategorieDeciplus[] }>(`/products?zoneId=${z}&showOnlineSchedulerDatas=true`),
    appel<{ response: NoeudProduitDeciplus[] }>(`/product-nodes?zoneId=${z}&showOnlineSchedulerDatas=true`),
  ]);
  return { categories: produits.corps.response ?? [], noeuds: noeuds.corps.response ?? [] };
}

/* ---------- Outils ---------- */

/** Horodatage au format attendu par Deciplus (ex. 2026-02-11T14:12:00+0100), heure de Paris. */
function horodatage(d = new Date()): string {
  const parties = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZoneName: "longOffset",
    }).formatToParts(d).map((p) => [p.type, p.value]),
  );
  const decalage = (parties.timeZoneName || "GMT+01:00").replace("GMT", "").replace(":", "") || "+0000";
  return `${parties.year}-${parties.month}-${parties.day}T${parties.hour}:${parties.minute}:${parties.second}${decalage}`;
}
