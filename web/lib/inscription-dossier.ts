/* ------------------------------------------------------------------
   Dossier d'inscription en ligne : type partagé entre la page
   (/inscription-en-ligne) et la route serveur (/api/inscription).

   Ce fichier est PUR : aucun import serveur, aucun accès réseau.
   Il peut être importé côté client comme côté serveur.

   Les règles de controlerDossier() reprennent celles de la page
   (components/inscription/Inscription.tsx). Le serveur les rejoue
   systématiquement : on ne fait jamais confiance au navigateur.
   ------------------------------------------------------------------ */

import { nettoyerPrestations } from "./grille";

/* Identifiants des offres : doivent rester alignés sur lib/grille.ts
   (DUREES, PRESTATIONS, ACCES). Recopiés ici pour garder ce fichier
   autonome et lisible côté serveur. */
export const DUREES_IDS = ["1m", "3m", "12m"] as const;
export const OPTIONS_IDS = ["yanga", "coaching", "cours", "expert", "nutrition"] as const;
export const ACCES_IDS = ["qr", "badge"] as const;
export const MODES_IDS = ["cb", "sepa"] as const;

export type DureeInscription = (typeof DUREES_IDS)[number];
export type OptionInscription = (typeof OPTIONS_IDS)[number];
export type AccesInscription = (typeof ACCES_IDS)[number];
export type ModeReglement = (typeof MODES_IDS)[number];

/** Poids maximum de la photo (octets décodés), environ 2 Mo. */
export const PHOTO_MAX_OCTETS = 2 * 1024 * 1024;
/** Poids maximum de la signature (octets décodés). Un tracé PNG pèse quelques dizaines de Ko. */
export const SIGNATURE_MAX_OCTETS = 500 * 1024;

export type DossierInscription = {
  /* Formule */
  duree: DureeInscription;
  options: OptionInscription[];
  acces: AccesInscription;
  renouvellement: boolean;

  /* Identité et coordonnées */
  nom: string;
  prenom: string;
  /** AAAA-MM-JJ */
  naissance: string;
  tel: string;
  email: string;
  adresse: string;
  cp: string;
  ville: string;
  profession: string;

  /* Parrainage et mineur */
  parrainage: boolean;
  parrain: string;
  representant: string;

  /* Règlement */
  mode: ModeReglement;
  /** Requis si mode = "sepa" (contrôle modulo 97). */
  iban?: string;
  /** BIC de la banque : EXIGÉ par Deciplus pour enregistrer un RIB
      (POST /members/{id}/bank). Facultatif ici tant que la page ne le
      demande pas ; la route le réclame en mode réel si mode = "sepa". */
  bic?: string;

  /* Engagements */
  cgv: boolean;
  /** Attestation de santé (la page l'appelle encore « certificat »). */
  sante: boolean;
  autorisation: boolean;
  demarrage: boolean;
  newsletter: boolean;

  /* Signature */
  /** Doit valoir « lu et approuvé » (casse et espaces ignorés). */
  mention: string;
  /** data URL PNG du tracé de signature. */
  signature: string;
  /** data URL JPEG ou PNG, facultative, environ 2 Mo au plus. */
  photo?: string;
};

/* ---------- Outils ---------- */

const texte = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const vrai = (v: unknown) => v === true;
const parmi = <T extends string>(liste: readonly T[], v: unknown, defaut: T): T =>
  (liste as readonly string[]).includes(v as string) ? (v as T) : defaut;

/** Date du jour à Paris (AAAA, MM, JJ) : identique sur le navigateur et sur le serveur (UTC). */
function aujourdhuiParis(maintenant = new Date()) {
  const [a, m, j] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(maintenant)
    .split("-")
    .map(Number);
  return { a, m, j };
}

/** Âge révolu à partir d'une date AAAA-MM-JJ, ou null si la date est invalide. */
export function ageRevolu(naissance: string, maintenant = new Date()): number | null {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(naissance);
  if (!r) return null;
  const [a, m, j] = [Number(r[1]), Number(r[2]), Number(r[3])];
  const d = new Date(Date.UTC(a, m - 1, j));
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== m - 1 || d.getUTCDate() !== j) return null; // 31 février, etc.
  const t = aujourdhuiParis(maintenant);
  let ans = t.a - a;
  if (t.m < m || (t.m === m && t.j < j)) ans--;
  return ans;
}

/** IBAN sans espaces, en majuscules. */
export const normaliserIban = (iban: string) => iban.replace(/\s+/g, "").toUpperCase();

/** Contrôle IBAN : format général puis clé modulo 97 (norme ISO 13616). */
export function ibanValide(iban: string): boolean {
  const s = normaliserIban(iban);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  if (s.startsWith("FR") && s.length !== 27) return false;
  // On déplace les 4 premiers caractères à la fin, lettres -> nombres (A = 10 ... Z = 35).
  const chiffres = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  // Calcul du reste par morceaux pour ne pas dépasser la précision des nombres JS.
  let reste = 0;
  for (let i = 0; i < chiffres.length; i += 7) reste = Number(String(reste) + chiffres.slice(i, i + 7)) % 97;
  return reste === 1;
}

/** BIC : 8 ou 11 caractères (banque, pays, localité, agence facultative). */
export const bicValide = (bic: string) => /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic.replace(/\s+/g, "").toUpperCase());

/** Poids décodé d'une data URL base64, en octets. */
export function poidsDataUrl(dataUrl: string): number {
  const i = dataUrl.indexOf(",");
  const b64 = i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
  const remplissage = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - remplissage;
}

/* ---------- Lecture d'un corps JSON inconnu ---------- */

/** Transforme un JSON reçu (non fiable) en dossier typé : valeurs bornées,
    booléens stricts, listes filtrées. Ne valide pas : voir controlerDossier(). */
export function lireDossier(brut: unknown): DossierInscription {
  const o = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  const options = Array.isArray(o.options)
    ? (nettoyerPrestations(o.options.filter((x): x is OptionInscription => (OPTIONS_IDS as readonly unknown[]).includes(x))) as OptionInscription[])
    : [];
  const iban = texte(o.iban, 50);
  const bic = texte(o.bic, 20);
  const photo = typeof o.photo === "string" && o.photo ? o.photo : undefined;
  return {
    duree: parmi(DUREES_IDS, o.duree, "12m"),
    options,
    acces: parmi(ACCES_IDS, o.acces, "qr"),
    renouvellement: vrai(o.renouvellement),
    nom: texte(o.nom, 80),
    prenom: texte(o.prenom, 80),
    naissance: texte(o.naissance, 10),
    tel: texte(o.tel, 25),
    email: texte(o.email, 120),
    adresse: texte(o.adresse, 160),
    cp: texte(o.cp, 5),
    ville: texte(o.ville, 80),
    profession: texte(o.profession, 80),
    parrainage: vrai(o.parrainage),
    parrain: texte(o.parrain, 120),
    representant: texte(o.representant, 120),
    mode: parmi(MODES_IDS, o.mode, "cb"),
    iban: iban || undefined,
    bic: bic || undefined,
    cgv: vrai(o.cgv),
    sante: vrai(o.sante),
    autorisation: vrai(o.autorisation),
    demarrage: vrai(o.demarrage),
    newsletter: vrai(o.newsletter),
    mention: texte(o.mention, 40),
    signature: typeof o.signature === "string" ? o.signature : "",
    photo,
  };
}

/* ---------- Contrôle ---------- */

/** Contrôle complet du dossier. Renvoie { champ: message } ; objet vide si tout est bon.
    Mêmes messages que la page, pour pouvoir les afficher tels quels sous les champs. */
export function controlerDossier(d: DossierInscription, maintenant = new Date()): Record<string, string> {
  const e: Record<string, string> = {};
  const ans = ageRevolu(d.naissance, maintenant);

  if (!d.prenom.trim()) e.prenom = "Indiquez votre prénom.";
  if (!d.nom.trim()) e.nom = "Indiquez votre nom.";
  if (ans === null) e.naissance = "Indiquez votre date de naissance.";
  else if (ans < 14 || ans > 110) e.naissance = "Vérifiez votre date de naissance.";
  if (!/^(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(d.tel.trim())) e.tel = "Un numéro de portable valide, par exemple 06 12 34 56 78.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = "Une adresse e-mail valide.";
  if (!d.adresse.trim()) e.adresse = "Indiquez votre adresse.";
  if (!/^\d{5}$/.test(d.cp.trim())) e.cp = "5 chiffres.";
  if (!d.ville.trim()) e.ville = "Indiquez votre ville.";
  if (d.parrainage && !d.parrain.trim()) e.parrain = "Le nom de votre parrain ou marraine.";
  if (ans !== null && ans < 18) {
    if (!d.representant.trim()) e.representant = "Nom et prénom d'un parent ou tuteur.";
    if (!d.autorisation) e.autorisation = "L'autorisation parentale est obligatoire.";
  }

  if (d.mode === "sepa") {
    if (!d.iban) e.iban = "Indiquez l'IBAN du compte à prélever.";
    else if (!ibanValide(d.iban)) e.iban = "Cet IBAN n'est pas valide, vérifiez-le.";
    if (d.bic && !bicValide(d.bic)) e.bic = "Ce BIC n'est pas valide (8 ou 11 caractères).";
  }

  if (!d.cgv) e.cgv = "Merci d'accepter les conditions générales.";
  if (!d.sante) e.sante = "Cet engagement est obligatoire.";
  if (d.mention.trim().toLowerCase().replace(/\s+/g, " ") !== "lu et approuvé") e.mention = "Recopiez exactement « lu et approuvé ».";

  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d.signature)) e.signature = "Signez dans le cadre.";
  else if (poidsDataUrl(d.signature) > SIGNATURE_MAX_OCTETS) e.signature = "Signature trop lourde, recommencez le tracé.";

  if (d.photo) {
    if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(d.photo)) e.photo = "La photo doit être au format JPEG ou PNG.";
    else if (poidsDataUrl(d.photo) > PHOTO_MAX_OCTETS) e.photo = "Photo trop lourde (2 Mo au plus).";
  }

  return e;
}

/* ---------- Réponses de la route /api/inscription ---------- */

/** Ce que renvoie POST /api/inscription (pour typer le fetch de la page). */
export type ReponseInscription =
  | { ok: true; demo: true; membreId: "demo" }
  | { ok: true; demo?: false; membreId: number; paiementUrl?: string }
  | { ok: false; erreurs: Record<string, string> }
  | { ok: false; etape: string; message: string };
