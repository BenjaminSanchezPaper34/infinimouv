/* ------------------------------------------------------------------
   POST /api/inscription : reçoit le contrat signé de la page
   /inscription-en-ligne et l'envoie à Deciplus.

   Mode démonstration (variables Deciplus absentes) : on valide le
   dossier, on attend un court instant et on répond
   { ok: true, demo: true, membreId: "demo" }. Rien ne part.

   Mode réel, dans l'ordre :
     1. fiche adhérent        POST /members
     2. photo (facultative)   PUT  /members/{id}/photo   (non bloquant)
     3. SEPA uniquement       POST /members/{id}/bank + POST /mandates/{rum}/sign
     4. panier et paiement    POST /cart, puis POST /web-payments (URL CB)
                              ou POST /carts/{uid}/checkout si rien à payer
     5. contrat signé         POST /members/{id}/documents (non bloquant)
     6. e-mail de bienvenue   si rien n'est à régler par carte ; sinon il part
                              après confirmation du paiement (page de retour
                              ou webhook de notification, voir lib/emails/).

   E-mail de bienvenue en démonstration : non envoyé, sauf si
   EMAIL_BIENVENUE_DEMO=1 ET une clé d'envoi est posée (essai réel).

   Réponses : voir ReponseInscription dans lib/inscription-dossier.ts.
   Journaux : uniquement l'étape et le statut HTTP. Jamais d'IBAN, de
   données de santé ni d'identité.
   Runtime Node par défaut (pas d'edge) : Buffer et FormData natifs.
   ------------------------------------------------------------------ */

import { after } from "next/server";
import { calculer, eur } from "@/lib/grille";
import { envoyerBienvenue } from "@/lib/emails/bienvenue-envoi";
import { avecJeton, creerJeton } from "@/lib/inscription-jeton";
import { lignesPanier } from "@/lib/deciplus-correspondance";
import {
  ErreurDeciplus,
  ajouterRibEtSignerMandat,
  creerMembre,
  creerPanierEtPayer,
  deposerDocument,
  mettrePhoto,
  modeDemo,
  type TraceSignature,
} from "@/lib/deciplus";
import { ageRevolu, bicValide, controlerDossier, lireDossier, type DossierInscription, type ReponseInscription } from "@/lib/inscription-dossier";

/** Au-delà, Vercel refuse de toute façon le corps (4,5 Mo). */
const CORPS_MAX_OCTETS = 4 * 1024 * 1024;

const reponse = (corps: ReponseInscription, statut = 200) => Response.json(corps, { status: statut, headers: { "Cache-Control": "no-store" } });
const echec = (etape: string, message: string, statut = 502) => reponse({ ok: false, etape, message }, statut);

export async function POST(request: Request) {
  /* ---------- Lecture et contrôle ---------- */
  if (Number(request.headers.get("content-length") || 0) > CORPS_MAX_OCTETS) {
    return echec("lecture", "Dossier trop lourd : allégez la photo et réessayez.", 413);
  }
  let brut: unknown;
  try {
    brut = await request.json();
  } catch {
    return echec("lecture", "Dossier illisible.", 400);
  }
  const d = lireDossier(brut);
  const erreurs = controlerDossier(d);
  if (Object.keys(erreurs).length) return reponse({ ok: false, erreurs }, 400);

  /* ---------- Démonstration ---------- */
  if (modeDemo()) {
    await new Promise((r) => setTimeout(r, 800));
    if (process.env.EMAIL_BIENVENUE_DEMO === "1") {
      // Essai de l'e-mail de bienvenue sans Deciplus (n'envoie que si une clé d'envoi existe).
      const origine = new URL(request.url).origin;
      after(() => envoyerBienvenue(d.email, { prenom: d.prenom, duree: d.duree, options: d.options, acces: d.acces, mode: d.mode, site: origine }).then(() => undefined));
    }
    return reponse({ ok: true, demo: true, membreId: "demo" });
  }

  /* ---------- Vérifications avant toute écriture chez Deciplus ---------- */
  const { lignes, manquants } = lignesPanier(d);
  if (manquants.length) {
    // Correspondance offre -> produit incomplète : on ne crée rien.
    console.error(`[inscription] correspondance incomplète : ${manquants.join(", ")}`);
    return echec("configuration", "L'inscription en ligne n'est pas encore ouverte pour cette formule. Contactez l'accueil du club.", 503);
  }
  if (d.mode === "sepa" && (!d.bic || !bicValide(d.bic))) {
    // Deciplus exige le BIC pour enregistrer un RIB.
    return reponse({ ok: false, erreurs: { bic: "Indiquez le BIC de votre banque (8 ou 11 caractères, sur votre RIB)." } }, 400);
  }

  const origine = new URL(request.url).origin;
  const pageUrl = `${origine}/inscription-en-ligne`;
  const trace: TraceSignature = {
    url: pageUrl,
    navigateur: [
      request.headers.get("user-agent") || "inconnu",
      `lang=${(request.headers.get("accept-language") || "").split(",")[0] || "fr-FR"}`,
    ].join(" | "),
  };
  const mineur = (ageRevolu(d.naissance) ?? 99) < 18;

  let etape = "membre";
  try {
    /* 1. Fiche adhérent */
    const membre = await creerMembre({
      prenom: d.prenom,
      nom: d.nom,
      naissance: d.naissance,
      email: d.email,
      portable: d.tel,
      adresse: d.adresse,
      cp: d.cp,
      ville: d.ville,
      newsletter: d.newsletter,
      profession: d.profession || undefined,
      noteAccueil: noteAccueil(d, mineur),
    });
    if ("doublon" in membre) {
      return echec("membre", "Un dossier existe déjà à ce nom et cette date de naissance. Contactez l'accueil du club pour finaliser votre inscription.", 409);
    }
    const membreId = membre.id;

    /* 2. Photo : un refus (format, taille) ne bloque pas l'inscription. */
    if (d.photo) {
      etape = "photo";
      try {
        if (!(await mettrePhoto(membreId, d.photo))) console.warn("[inscription] photo refusée par Deciplus (422)");
      } catch (e) {
        console.warn(`[inscription] photo non envoyée (${e instanceof ErreurDeciplus ? e.statut : "réseau"})`);
      }
    }

    /* 3. Prélèvement SEPA : RIB puis signature du mandat */
    if (d.mode === "sepa") {
      etape = "sepa";
      await ajouterRibEtSignerMandat(
        membreId,
        {
          iban: d.iban!,
          bic: d.bic!,
          titulaire: mineur && d.representant ? d.representant : `${d.prenom} ${d.nom}`,
          adresse: d.adresse,
          cp: d.cp,
          ville: d.ville,
        },
        trace,
      );
    }

    /* 4. Panier et paiement de ce qui est dû aujourd'hui */
    etape = "paiement";
    const retourBase = process.env.DECIPLUS_RETURN_URL || `${origine}/inscription-en-ligne/retour`;
    const notificationBase = process.env.DECIPLUS_NOTIFICATION_URL || `${origine}/api/inscription/notification`;
    const attenduCts = calculer(d.duree, d.options, d.acces).aujourdhui;
    // Jeton signé joint aux deux adresses : il lie le retour et la notification à CE
    // panier (le swagger ne prévoit aucune signature de la part de Deciplus).
    const jeton = (cartId: number) =>
      creerJeton({ cartId, membreId, duree: d.duree, options: d.options, acces: d.acces, mode: d.mode, montantCts: attenduCts });
    const paiement = await creerPanierEtPayer({
      membreId,
      lignes,
      trace,
      retourUrl: (cartId) => avecJeton(retourBase, jeton(cartId)),
      notificationUrl: (cartId) => avecJeton(notificationBase, jeton(cartId)),
    });

    // Garde-fou : le montant Deciplus doit correspondre à notre grille.
    const attendu = attenduCts / 100;
    if (paiement.montantImmediat > 0 && Math.abs(paiement.montantImmediat - attendu) > 0.01) {
      console.warn(`[inscription] écart de montant : Deciplus ${paiement.montantImmediat} / grille ${attendu}`);
    }

    /* 5. Contrat signé : non bloquant (la vente est déjà enregistrée). */
    etape = "document";
    try {
      await deposerContrat(membreId, d, mineur);
    } catch (e) {
      console.warn(`[inscription] contrat non déposé (${e instanceof ErreurDeciplus ? e.statut : "réseau"})`);
    }

    /* 6. Rien à payer par carte : l'inscription est complète, on souhaite la bienvenue tout de suite. */
    if (paiement.type === "accepte") {
      const montantRegleCts = Math.round(paiement.montantImmediat * 100);
      after(() =>
        envoyerBienvenue(
          d.email,
          { prenom: d.prenom, duree: d.duree, options: d.options, acces: d.acces, mode: d.mode, montantRegleCts, site: origine },
          `bienvenue-panier-${paiement.cartId}`,
        ).then((r) => {
          if (!r.ok) console.warn(`[inscription] e-mail de bienvenue non envoyé (${r.statut})`);
        }),
      );
    }

    return reponse({ ok: true, membreId, paiementUrl: paiement.type === "redirection" ? paiement.paiementUrl : undefined });
  } catch (e) {
    // Aucun détail technique ni secret vers le navigateur.
    console.error(`[inscription] échec à l'étape ${etape} (${e instanceof ErreurDeciplus ? `${e.route} ${e.statut}` : "erreur inattendue"})`);
    return echec(etape, MESSAGES[etape] ?? MESSAGES.defaut);
  }
}

/* ---------- Messages présentés au visiteur ---------- */

const MESSAGES: Record<string, string> = {
  membre: "Votre fiche n'a pas pu être créée. Réessayez dans quelques minutes ou contactez l'accueil du club.",
  sepa: "Votre mandat de prélèvement n'a pas pu être enregistré. Vérifiez votre IBAN et votre BIC, ou contactez l'accueil du club.",
  paiement: "Le paiement n'a pas pu être lancé. Votre fiche est créée : l'accueil du club finalisera votre inscription.",
  defaut: "Une erreur est survenue. Réessayez dans quelques minutes ou contactez l'accueil du club.",
};

/* ---------- Outils ---------- */

/** Note interne visible à l'accueil sur la fiche Deciplus. */
function noteAccueil(d: DossierInscription, mineur: boolean): string {
  const l = [
    "Inscription en ligne.",
    `Accès choisi : ${d.acces === "badge" ? "badge" : "QR code"}.`,
    d.renouvellement ? "Réinscription (ancien adhérent)." : "",
    d.parrainage && d.parrain ? `Parrainé par : ${d.parrain}.` : "",
    mineur ? `Mineur, représentant légal : ${d.representant}.` : "",
    d.demarrage ? "Accès immédiat demandé (renonciation au délai de rétractation pour la période utilisée)." : "",
    d.profession ? `Profession : ${d.profession}.` : "",
  ];
  return l.filter(Boolean).join(" ");
}

/** Dépose dans le dossier « contrats » du membre :
    - le tracé de signature (PNG) ;
    - un récapitulatif texte des choix et engagements acceptés.
    TODO : remplacer par le contrat PDF complet quand sa génération serveur
    sera en place (aucune dépendance ajoutée pour l'instant).
    Le récapitulatif ne contient jamais l'IBAN. */
async function deposerContrat(membreId: number, d: DossierInscription, mineur: boolean) {
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date()); // AAAA-MM-JJ
  const heure = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long", timeStyle: "medium" }).format(new Date());
  const calc = calculer(d.duree, d.options, d.acces);

  const signature = Buffer.from(d.signature.slice(d.signature.indexOf(",") + 1), "base64");
  await deposerDocument(membreId, {
    nom: `signature-contrat-${jour}-${membreId}.png`,
    type: "image/png",
    contenu: new Uint8Array(signature),
    description: mineur ? "Signature du représentant légal, contrat en ligne" : "Signature de l'adhérent, contrat en ligne",
    dossier: "contrats",
  });

  const recap = [
    "INFINI MOUV : contrat d'abonnement signé en ligne",
    `Signé le ${heure} (heure de Paris)`,
    "",
    `Adhérent : ${d.prenom} ${d.nom}, né(e) le ${d.naissance}`,
    mineur ? `Représentant légal signataire : ${d.representant}` : "",
    "",
    `Formule : ${calc.duree.label} (${calc.duree.engagement}), ${eur(calc.duree.mensuel)} par mois`,
    calc.prestations.length ? `Options : ${calc.prestations.map((p) => `${p.nom} (${eur(p.mensuel)} par mois)`).join(" ; ")}` : "Options : aucune",
    `Mensualité totale : ${eur(calc.mensualite)}`,
    `Réglé à l'inscription : ${eur(calc.aujourdhui)} (1re mensualité et pack starter)`,
    `Accès : ${calc.acces.nom}`,
    `Règlement des mensualités : ${d.mode === "sepa" ? "prélèvement SEPA (mandat signé en ligne)" : "carte bancaire"}`,
    "",
    "Engagements acceptés :",
    "- Conditions générales de vente et règlement intérieur : oui",
    "- Attestation d'aptitude à la pratique sportive : oui",
    mineur ? "- Autorisation parentale : oui" : "",
    `- Accès immédiat sans attendre la fin du délai de rétractation : ${d.demarrage ? "oui" : "non"}`,
    `- Newsletter par e-mail : ${d.newsletter ? "oui" : "non"}`,
    `Mention manuscrite : « ${d.mention} »`,
  ].filter((x, i, t) => x !== "" || t[i - 1] !== "");

  await deposerDocument(membreId, {
    nom: `contrat-recapitulatif-${jour}-${membreId}.txt`,
    type: "text/plain; charset=utf-8",
    contenu: recap.join("\n"),
    description: "Récapitulatif du contrat signé en ligne",
    dossier: "contrats",
  });
}
