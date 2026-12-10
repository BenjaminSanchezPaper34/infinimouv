/* ------------------------------------------------------------------
   E-mails de la résiliation en ligne (article L215-1-1 du Code de la
   consommation, « résiliation en trois clics ») :
   - notification au club, avec l'adresse de l'adhérent en « répondre à » ;
   - accusé de réception à l'adhérent, sur support durable, avec la date
     et l'heure de réception (preuve) et l'information que le club
     confirmera la date d'effet.
   ------------------------------------------------------------------ */

import { PIED_TEXTE, echapper, enveloppe, paragraphe, tableau, titre } from "./gabarit";

export type DemandeResiliation = {
  reference: string;
  prenom: string;
  nom: string;
  email: string;
  tel: string;
  /** AAAA-MM-JJ */
  naissance: string;
  motif: string;
  /** "plus-tot" ou une date AAAA-MM-JJ. */
  effet: "plus-tot" | string;
  /** Date et heure de réception, en toutes lettres, heure de Paris. */
  recuLe: string;
};

/** AAAA-MM-JJ -> JJ/MM/AAAA */
export const dateFr = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : iso);

const effetTexte = (d: DemandeResiliation) => (d.effet === "plus-tot" ? "Au plus tôt, selon les conditions du contrat" : `Le ${dateFr(d.effet)} (souhaitée)`);

function lignes(d: DemandeResiliation, html: boolean): [string, string][] {
  const e = html ? echapper : (s: string) => s;
  return [
    ["Référence", e(d.reference)],
    ["Reçue le", e(d.recuLe)],
    ["Adhérent", e(`${d.prenom} ${d.nom}`)],
    ["Date de naissance", e(dateFr(d.naissance))],
    ["E-mail", e(d.email)],
    ["Téléphone", e(d.tel)],
    ["Date d'effet", e(effetTexte(d))],
    ["Motif", d.motif ? e(d.motif) : "Non précisé"],
  ];
}

/** Notification envoyée au club. */
export function emailResiliationClub(d: DemandeResiliation) {
  const l = lignes(d, true);
  const html = enveloppe({
    apercu: `Demande de résiliation de ${d.prenom} ${d.nom}, reçue le ${d.recuLe}.`,
    surtitre: "Résiliation en ligne",
    titre: "Nouvelle demande de résiliation",
    corps: [
      paragraphe("Une demande de résiliation a été déposée sur le site. L'adhérent a reçu un accusé de réception automatique."),
      tableau(l),
      titre("À faire"),
      paragraphe("Retrouver l'adhérent dans le logiciel du club, vérifier ses engagements en cours, puis lui confirmer par écrit la date à laquelle le contrat prend fin et ses effets (dernier prélèvement, fin de l'accès). Pour lui répondre, utilisez simplement « Répondre »."),
    ].join("\n"),
  });
  const texte = [
    "Nouvelle demande de résiliation déposée sur le site.",
    "",
    ...lignes(d, false).map(([k, v]) => `${k} : ${v}`),
    "",
    "À faire : retrouver l'adhérent, vérifier ses engagements, puis lui confirmer par écrit la date de fin du contrat et ses effets.",
  ].join("\n");
  return { sujet: `Résiliation en ligne : ${d.prenom} ${d.nom} (${d.reference})`, html, texte };
}

/** Accusé de réception envoyé à l'adhérent. */
export function emailResiliationAccuse(d: DemandeResiliation) {
  const l = lignes(d, true);
  const html = enveloppe({
    apercu: `Nous avons bien reçu votre demande de résiliation le ${d.recuLe}.`,
    surtitre: "Accusé de réception",
    titre: "Votre demande de résiliation est bien reçue",
    corps: [
      paragraphe(`Bonjour ${echapper(d.prenom)},`),
      paragraphe(`Nous avons bien reçu votre demande de résiliation le <strong>${echapper(d.recuLe)}</strong> (heure de Paris). Gardez cet e-mail : il vaut preuve de la date de votre demande.`),
      titre("Votre demande"),
      tableau(l),
      titre("La suite"),
      paragraphe("Le club vous confirmera par écrit la date à laquelle votre contrat prend fin et ce que cela implique (dernière mensualité, fin de votre accès), selon les conditions de votre contrat."),
      paragraphe("Une erreur dans votre demande, ou vous changez d'avis ? Répondez simplement à cet e-mail ou appelez l'accueil."),
      paragraphe("L'équipe Infini Mouv"),
    ].join("\n"),
  });
  const texte = [
    `Bonjour ${d.prenom},`,
    "",
    `Nous avons bien reçu votre demande de résiliation le ${d.recuLe} (heure de Paris). Gardez cet e-mail : il vaut preuve de la date de votre demande.`,
    "",
    "VOTRE DEMANDE",
    ...lignes(d, false).map(([k, v]) => `- ${k} : ${v}`),
    "",
    "LA SUITE",
    "Le club vous confirmera par écrit la date à laquelle votre contrat prend fin et ce que cela implique (dernière mensualité, fin de votre accès).",
    "Une erreur, ou vous changez d'avis ? Répondez à cet e-mail ou appelez l'accueil.",
    PIED_TEXTE,
  ].join("\n");
  return { sujet: `Accusé de réception de votre demande de résiliation (${d.reference})`, html, texte };
}
