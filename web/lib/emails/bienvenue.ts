/* ------------------------------------------------------------------
   E-mail de bienvenue, envoyé après une inscription en ligne réussie
   (paiement confirmé, ou rien à régler par carte).

   Contenu volontairement limité : prénom, formule, montants, prochaines
   étapes, coordonnées. JAMAIS d'IBAN, de données de santé, de date de
   naissance ni d'adresse postale dans cet e-mail.
   ------------------------------------------------------------------ */

import { calculer, eur } from "@/lib/grille";
import type { AccesInscription, DureeInscription, ModeReglement, OptionInscription } from "@/lib/inscription-dossier";
import { CLUB, HORAIRES_TEXTE, PIED_TEXTE, bouton, echapper, enveloppe, etapes, lien, paragraphe, tableau, titre } from "./gabarit";

export type DonneesBienvenue = {
  prenom: string;
  duree: DureeInscription;
  options: OptionInscription[];
  acces: AccesInscription;
  mode: ModeReglement;
  /** Montant réellement réglé à l'inscription, en centimes. Défaut : calcul de la grille. */
  montantRegleCts?: number;
  /** Adresse publique du site, sans barre finale (liens CGV et résiliation). */
  site: string;
};

/** Chemin du PDF des conditions générales (même fichier que la page d'inscription). */
export const CGV_CHEMIN = "/documents/contrat-inscription-infini-mouv.pdf";
export const RESILIATION_CHEMIN = "/resilier-mon-abonnement";

export function emailBienvenue(d: DonneesBienvenue): { sujet: string; html: string; texte: string } {
  const c = calculer(d.duree, d.options, d.acces);
  const regle = d.montantRegleCts ?? c.aujourdhui;
  const prenom = echapper(d.prenom.trim() || "");
  const badge = d.acces === "badge";
  const cgv = `${d.site}${CGV_CHEMIN}`;
  const resiliation = `${d.site}${RESILIATION_CHEMIN}`;

  const options = c.prestations.length ? c.prestations.map((p) => `${p.nom} (${eur(p.mensuel)}/mois)`).join("<br>") : "Aucune";
  const recap: [string, string][] = [
    ["Formule", `${c.duree.label}, ${c.duree.engagement.toLowerCase()}`],
    ["Options", options],
    ["Accès", c.acces.nom],
    ["Mensualité", eur(c.mensualite)],
    ["Règlement des mensualités", d.mode === "sepa" ? "Prélèvement SEPA" : "Carte bancaire"],
    ["Réglé aujourd'hui", `${eur(regle)}<br><span style="font-weight:400;font-size:13px;">1re mensualité et pack starter</span>`],
  ];

  const suite = [
    {
      titre: "Téléchargez l'appli Xplor Active",
      texte: badge
        ? "Le planning des cours, vos réservations et votre espace adhérent, sur votre téléphone."
        : "Votre QR code d'accès y apparaît : c'est votre clé pour entrer au club. Vous y trouverez aussi le planning des cours et vos réservations.",
    },
    badge
      ? { titre: "Retirez votre badge à l'accueil", texte: "Il vous attend à l'accueil, du lundi au vendredi de 9h30 à 12h et de 14h30 à 20h, et le samedi de 9h30 à 12h." }
      : { titre: "Entrez avec votre QR code", texte: "Présentez-le au lecteur à l'entrée. Si l'appli ne l'affiche pas, l'accueil vous aide à le retrouver." },
    { titre: "Réservez votre séance coaching start", texte: "Elle est comprise dans votre pack starter : calez-la avec l'accueil, par téléphone ou sur place." },
  ];

  const corps = [
    paragraphe(`Bonjour ${prenom},`),
    paragraphe("Votre inscription est enregistrée : bienvenue au club ! Voici le récapitulatif de votre formule et tout ce qu'il faut pour bien démarrer."),
    titre("Votre formule"),
    tableau(recap),
    titre("Prochaines étapes"),
    etapes(suite),
    titre("Horaires"),
    paragraphe(`<strong>${HORAIRES_TEXTE.acces}.</strong><br>Accueil :<br>${HORAIRES_TEXTE.accueil.join("<br>")}`),
    bouton("Nous appeler", `tel:${CLUB.telephoneLien}`),
    paragraphe(`Votre contrat signé et votre reçu de paiement vous sont envoyés séparément par le logiciel du club. Une question ? Répondez simplement à cet e-mail.`),
    paragraphe("À très vite à la salle,<br>L'équipe Infini Mouv"),
  ].join("\n");

  const pied = `${lien("Conditions générales de vente", cgv)} &nbsp;·&nbsp; ${lien("Résilier mon abonnement", resiliation)}`;

  const html = enveloppe({
    apercu: `Votre inscription est enregistrée. Récapitulatif et prochaines étapes.`,
    surtitre: "Inscription validée",
    titre: `Bienvenue chez Infini Mouv${prenom ? `, ${prenom}` : ""} !`,
    corps,
    piedSupplementaire: pied,
  });

  const texte = [
    `Bonjour ${d.prenom.trim()},`,
    "",
    "Votre inscription est enregistrée : bienvenue au club !",
    "",
    "VOTRE FORMULE",
    `- Formule : ${c.duree.label}, ${c.duree.engagement.toLowerCase()}`,
    `- Options : ${c.prestations.length ? c.prestations.map((p) => `${p.nom} (${eur(p.mensuel)}/mois)`).join(" ; ") : "aucune"}`,
    `- Accès : ${c.acces.nom}`,
    `- Mensualité : ${eur(c.mensualite)}`,
    `- Règlement des mensualités : ${d.mode === "sepa" ? "prélèvement SEPA" : "carte bancaire"}`,
    `- Réglé aujourd'hui : ${eur(regle)} (1re mensualité et pack starter)`,
    "",
    "PROCHAINES ÉTAPES",
    ...suite.map((s, i) => `${i + 1}. ${s.titre} : ${s.texte}`),
    "",
    "HORAIRES",
    `${HORAIRES_TEXTE.acces}.`,
    `Accueil : ${HORAIRES_TEXTE.accueil.join(" ; ")}.`,
    "",
    "Votre contrat signé et votre reçu de paiement vous sont envoyés séparément. Une question ? Répondez à cet e-mail.",
    "",
    `Conditions générales de vente : ${cgv}`,
    `Résilier mon abonnement : ${resiliation}`,
    PIED_TEXTE,
  ].join("\n");

  return { sujet: "Bienvenue chez Infini Mouv : votre inscription est validée", html, texte };
}
