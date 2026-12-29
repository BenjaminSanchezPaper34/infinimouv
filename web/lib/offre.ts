/* ------------------------------------------------------------------
   Promotion en cours — SOURCE UNIQUE pour le popup et le bandeau.
   Pour une nouvelle promo : changer `id` (les visiteurs qui avaient fermé
   la précédente verront la nouvelle), les dates, les textes et les visuels.
   ------------------------------------------------------------------ */

export const OFFRE = {
  /** Sert de clé de mémorisation (popup / bandeau fermés). */
  id: "black-november-2026",

  /** Du 1er au 21 novembre inclus (confirmé par Cyril, comme le post Instagram) : la borne de fin est le 22 novembre à 0 h. */
  debut: new Date("2026-11-01T00:00:00"),
  fin: new Date("2026-11-22T00:00:00"),
  /** Libellé de la date de fin, affiché dans le bandeau. */
  finLibelle: "21/11",

  /** Bandeau de rappel (texte, toujours disponible). Repris de la bannière officielle. */
  bandeau: {
    accroche: "Exclu web Black November",
    offre: "2 mois d'abonnement offerts",
    condition: "avec le code BLACKNOVEMBER à l'accueil (abonnement 14 mois à 27,90 €)",
  },

  /** Popup visuel, activable format par format : tant qu'un visuel n'est pas
      prêt, le popup reste coupé sur ce format et le bandeau s'affiche seul,
      jamais d'image cassée en production. Mobile = écrans ≤ 640 px. */
  popup: {
    mobilePret: true,
    desktopPret: true,
    visuel: "/images/offre-black-november.webp",
    visuelMobile: "/images/offre-black-november-mobile.webp",
    alt: "Black November chez Infini Mouv : ne payez qu'en 2027, 2 mois d'abonnement offerts, exclusivité web avec le code BLACKNOVEMBER à présenter à l'accueil. Offre valable sur l'abonnement 14 mois à 27,90 €, voir conditions au club. Accès libre 6h-23h, 7j/7.",
  },
} as const;

/* ------------------------------------------------------------------
   Temps forts — prennent la main sur le BANDEAU (et la section d'accueil)
   pendant leur plage, puis la promo du mois reprend seule.
   Chaque temps fort a sa propre clé de mémorisation : un visiteur qui avait
   fermé le bandeau du mois voit quand même l'annonce de la soirée.
   Dates en heure de Paris (le site vise des visiteurs locaux).
   ------------------------------------------------------------------ */
export type TempsFort = {
  id: string;
  debut: Date;
  fin: Date;
  accroche: string;
  offre: string;
  condition: string;
  pastille: string;
  lien: string;
  /** Visuel portrait qui remplace le popup du mois (mobile ET desktop). */
  popup?: { cle: string; visuel: string; alt: string };
  /** Popup sans visuel : titre, texte et bouton, aux couleurs du site. */
  popupTexte?: { cle: string; surtitre: string; titre: string; texte: string; cta: string; lien: string };
};

/** Soirée des 10 ans, jeudi 16 octobre 2026 à 18h30.
    Textes repris MOT POUR MOT de la bannière officielle : on ne précise pas
    qui reçoit les 2 mois (adhérent seul ou adhérent + invité) tant que Cyril
    ne l'a pas confirmé. */
export const SOIREE = {
  debut: new Date("2026-10-16T18:30:00+02:00"),
  dateLibelle: "jeudi 16 octobre à 18h30",
  affiche: "/images/soiree-10-ans-affiche.webp",
  alt: "10e anniversaire d'Infini Mouv, le 16 octobre à 18h30 : ambiance musicale avec DJ et apéro dînatoire offert.",
};

/* Une seule clé pour toute la période : le popup de la soirée ne s'affiche
   qu'une fois, même quand le bandeau passe en « C'est ce soir ». */
const POPUP_SOIREE = { cle: "im-offer-soiree-10-ans", visuel: SOIREE.affiche, alt: SOIREE.alt };

export const TEMPS_FORTS: TempsFort[] = [
  {
    /* Décembre offert : post Instagram du 15/12/2026 (POSTS-1080x1440-INFINIMOUV.indd, version code en bas).
       Placé en tête : prend le popup et le bandeau jusqu'au 31/12 inclus, devant les bons cadeaux
       (qui gardent leur onglet dans la navigation et leur page). Textes repris du visuel. */
    id: "decembre-offert-2026",
    debut: new Date("2026-12-15T00:00:00+01:00"),
    fin: new Date("2027-01-01T00:00:00+01:00"),
    accroche: "N'attendez pas 2027",
    offre: "décembre offert",
    condition: "avec le code HAPPYCHRISTMAS, sur l'abonnement 12 mois à 27,90 €, jusqu'au 31/12",
    pastille: "Voir les tarifs",
    lien: "/tarifs",
    popup: {
      cle: "im-offer-decembre-offert-2026",
      visuel: "/images/offre-decembre-offert.webp",
      alt: "Décembre offert chez Infini Mouv : n'attendez pas 2027, inscrivez-vous maintenant avec le code HAPPYCHRISTMAS. Jusqu'au 31/12, sur l'abonnement 12 mois à 27,90 €, voir conditions au club.",
    },
  },
  {
    id: "soiree-10-ans-annonce",
    debut: new Date("2026-10-09T00:00:00+02:00"),
    fin: new Date("2026-10-16T00:00:00+02:00"),
    accroche: "Soirée des 10 ans, jeudi 16/10 à 18h30",
    offre: "2 mois offerts si vous invitez un proche",
    condition: "+ frais d'inscription à 0 € pour votre invité",
    pastille: "En savoir plus",
    lien: "/#soiree",
    popup: POPUP_SOIREE,
  },
  {
    id: "soiree-10-ans-jour-j",
    debut: new Date("2026-10-16T00:00:00+02:00"),
    fin: new Date("2026-10-17T00:00:00+02:00"),
    accroche: "C'est ce soir à 18h30 : soirée des 10 ans",
    offre: "2 mois offerts si vous invitez un proche",
    condition: "+ frais d'inscription à 0 € pour votre invité",
    pastille: "Ce soir · 18h30",
    lien: "/#soiree",
    popup: POPUP_SOIREE,
  },
  {
    /* Bons cadeaux de Noël : prix normal, sans remise (décision de Cyril, 01/12/2026).
       Vente en ligne (liens Stripe) ou à l'accueil depuis le 02/12/2026. */
    id: "bons-cadeaux-noel-2026",
    debut: new Date("2026-12-01T00:00:00+01:00"),
    fin: new Date("2026-12-25T00:00:00+01:00"),
    accroche: "Offrez la salle pour Noël",
    offre: "bons cadeaux de 1 à 12 mois",
    condition: "dès 27,90 € par mois, en ligne ou à l'accueil",
    pastille: "Voir les bons cadeaux",
    lien: "/offrir-la-salle",
    /* Visuel = post Instagram « Offrez le sport en cadeau » (POSTS-1080x1440-INFINIMOUV.indd, page 1),
       exporté le 02/12/2026. Nouvelle clé : le visuel remplace le popup texte des 1er et 2 décembre. */
    popup: {
      cle: "im-offer-bons-cadeaux-noel-2026-visuel",
      visuel: "/images/offre-bons-cadeaux-noel.webp",
      alt: "Nouveau chez Infini Mouv : offrez le sport en cadeau. Bon cadeau salle de sport, disponible à l'accueil et en ligne. 4 avenue du 11 Novembre 1918, 34300 Agde, 09 86 67 38 38, infini-mouv.fr",
    },
  },
];

/** Le temps fort en cours, s'il y en a un. */
export function tempsFortEnCours(maintenant = new Date()) {
  return TEMPS_FORTS.find((t) => maintenant >= t.debut && maintenant < t.fin) ?? null;
}

/** La section Soirée de l'accueil s'affiche jusqu'au lendemain de la soirée. */
export function soireeAVenir(maintenant = new Date()) {
  const jourJ = TEMPS_FORTS.find((t) => t.id === "soiree-10-ans-jour-j");
  return !!jourJ && maintenant < jourJ.fin;
}

export const CLE_POPUP = `im-offer-${OFFRE.id}`;
export const CLE_BANDEAU = `im-offer-banner-${OFFRE.id}`;

/** La promo est-elle en cours à cet instant (heure du visiteur) ? */
export function offreEnCours(maintenant = new Date()) {
  return maintenant >= OFFRE.debut && maintenant < OFFRE.fin;
}

/** Promo du mois ou temps fort en cours : le popup et le bandeau peuvent s'afficher. */
export function sollicitationEnCours(maintenant = new Date()) {
  return offreEnCours(maintenant) || tempsFortEnCours(maintenant) !== null;
}

/** Jours restants, jour de fin inclus (« Dernier jour » le 31). */
export function joursRestants(maintenant = new Date()) {
  return Math.max(1, Math.ceil((OFFRE.fin.getTime() - maintenant.getTime()) / 86_400_000));
}

/** Le popup a-t-il un visuel pour l'écran du visiteur ? (client uniquement) */
export function popupDisponible() {
  const mobile = window.matchMedia("(max-width: 640px)").matches;
  return mobile ? OFFRE.popup.mobilePret : OFFRE.popup.desktopPret;
}

/** Pages où ni popup ni bandeau ne s'affichent : l'inscription en ligne
    reprend déjà l'offre et ne doit pas être interrompu, et la résiliation doit rester
    directement accessible (article D. 215-1 du Code de la consommation). */
export function pageSansOffre(chemin: string | null) {
  return !!chemin && ["/inscription-en-ligne", "/apercu-tarifs", "/resilier-mon-abonnement"].some((p) => chemin.startsWith(p));
}
