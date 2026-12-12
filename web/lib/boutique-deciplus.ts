/* ------------------------------------------------------------------
   Mode « boutique Deciplus » de l'inscription en ligne.

   Sans API (refus d'Xplor du 11/12/2026), le visiteur compose sa
   formule sur notre site puis termine dans la boutique de l'Espace
   Membre Deciplus, ouverte directement sur la bonne prestation grâce
   au paramètre ?productId= (lu dans le code de l'Espace Membre : un
   visiteur connecté voit la prestation ajoutée au panier, un visiteur
   sans compte passe par l'inscription puis revient au panier).

   Les prestations Deciplus ne distinguent pas QUELLE option est prise,
   seulement COMBIEN d'options Confort et Premium : la correspondance se
   fait donc sur (durée, nb Confort, nb Premium). Le détail des options
   choisies est rappelé au visiteur et réglé à l'accueil.

   Copies « … WEB » créées le 12/12/2026 (vente en ligne active, frais
   d'inscription = pack starter 44,90 €), à partir des prestations « au mois »
   d'origine (n° d'origine en commentaire). Une combinaison absente n'existe pas dans
   Deciplus : elle se souscrit à l'accueil, tant que le club ne la crée
   pas.
   ------------------------------------------------------------------ */

import type { DureeId } from "./grille";

/** Bascule du parcours : "boutique" aujourd'hui, "api" le jour où Xplor l'autorise. */
export const MODE_INSCRIPTION: "boutique" | "api" = "boutique";

/** Le pack starter (44,90 €) est-il inclus dans les prestations vendues en ligne ?
    Oui depuis le 12/12/2026 : les copies « … WEB » portent 44,90 € de frais
    d'inscription (les prestations d'origine, vendues au comptoir, restent sans).
    À false, la page annonce un pack starter réglé à l'accueil. */
export const PACK_EN_LIGNE = true;

/** Adresse de la boutique de l'Espace Membre du club. */
export const BOUTIQUE = "https://member-app.deciplus.pro/infinimouv/shop";

/* Clé : `${durée}-${nb Confort}-${nb Premium}` → n° de prestation Deciplus. */
const PRESTATIONS_DECIPLUS: Record<string, number> = {
  // 12 mois (27,90 €/mois)
  "12m-0-0": 625, // (copie de 603) INFINI MOUV
  "12m-1-0": 626,  // (copie de 28) INFINI MOUV + 1 Option CONFORT
  "12m-2-0": 627,  // (copie de 31) INFINI MOUV + 2 Options CONFORT
  "12m-3-0": 628,  // (copie de 30) INFINI MOUV + 3 Options CONFORT
  "12m-0-1": 629, // (copie de 525) INFINI MOUV + 1 Option PREMIUM
  "12m-1-1": 630, // (copie de 564) INFINI MOUV + 1 Option PREMIUM + 1 option confort
  "12m-2-1": 640, // (copie de 566) INFINI MOUV +2 options conforts+1 option premium
  "12m-0-2": 631, // (copie de 526) INFINI MOUV + 2 Options PREMIUM
  "12m-1-2": 632, // (copie de 570) INFINI MOUV + 2 Option PREMIUM + 1 option confort
  "12m-2-2": 639, // (copie de 565) Infini mouv+2 options premiums+2 options confort
  // 3 mois (34,90 €/mois)
  "3m-0-0": 634,    // (copie de 2) INFINI MOUV 3 MOIS
  "3m-1-0": 637,  // (copie de 545) INFINI MOUV 3 MOIS + 1 OPTION CONFORT
  "3m-2-0": 636,  // (copie de 544) INFINI MOUV 3 MOIS + 2 OPTIONS CONFORT
  "3m-3-0": 641,  // (copie de 569) INFINI MOUV 3 MOIS + 3 OPTIONS CONFORT
  "3m-0-1": 643,  // (copie de 572) INFINI MOUV 3 MOIS + 1 OPTION PREMIUM
  // 1 mois (39,90 €)
  "1m-0-0": 635,    // (copie de 3) INFINI MOUV 1 MOIS
  "1m-1-0": 642,  // (copie de 571) INFINI MOUV 1 MOIS + 1 OPTION confort
  "1m-3-0": 633,   // (copie de 32) INFINI MOUV 1 mois + 3 options CONFORT
  "1m-0-1": 638,  // (copie de 546) INFINI MOUV 1 MOIS + 1 OPTION PREMIUM
};

/** N° de la prestation Deciplus d'une formule, ou null si elle n'existe pas. */
export function prestationDeciplus(duree: DureeId, nbConfort: number, nbPremium: number): number | null {
  return PRESTATIONS_DECIPLUS[`${duree}-${nbConfort}-${nbPremium}`] ?? null;
}

/** Lien vers la création de compte de l'Espace Membre, qui renvoie ensuite au
    panier avec la prestation (même parcours que l'Espace Membre génère quand un
    visiteur non connecté clique « Ajouter au panier » ; « Connexion » sur cette
    page conserve aussi la prestation pour un adhérent qui a déjà un compte). */
export const lienBoutique = (id: number) =>
  `${BOUTIQUE.replace(/\/shop$/, "/signUp")}?to=cart&productId=${id}`;
