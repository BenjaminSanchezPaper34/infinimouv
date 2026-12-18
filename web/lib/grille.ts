/* ------------------------------------------------------------------
   Grille tarifaire, en centimes : SOURCE UNIQUE de l'inscription en
   ligne (/inscription-en-ligne).
   Ne jamais dupliquer les montants ailleurs.
   Montants issus du contrat d'abonnement (à confirmer par le club
   avant toute vente en ligne).
   ------------------------------------------------------------------ */

export const DUREES = [
  { id: "1m", label: "1 mois", mois: 1, mensuel: 3990, engagement: "Sans engagement" },
  { id: "3m", label: "3 mois", mois: 3, mensuel: 3490, engagement: "Engagement 3 mois" },
  { id: "12m", label: "12 mois", mois: 12, mensuel: 2790, engagement: "Engagement 12 mois", phare: true },
] as const;

/* Les prestations se choisissent UNE PAR UNE : chaque option Confort
   coûte 5 €/mois, chaque option Premium 15 €/mois. Le prix n'est pas
   un forfait par gamme. */
export const PRESTATIONS = [
  { id: "yanga", famille: "Confort", nom: "Boisson hydratante Yanga® en accès illimité", mensuel: 500 },
  { id: "coaching", famille: "Confort", nom: "Suivi coaching mensuel", mensuel: 500 },
  { id: "cours", famille: "Confort", nom: "Cours collectifs encadrés par un coach", mensuel: 500 },
  { id: "expert", famille: "Premium", nom: "Suivi coaching expert", mensuel: 1500 },
  { id: "nutrition", famille: "Premium", nom: "Suivi nutritionnel personnalisé", mensuel: 1500 },
] as const;

/* Suivi coaching : une seule formule à la fois, mensuel (Confort) OU expert (Premium). */
const COACHINGS: readonly string[] = ["coaching", "expert"];

/** Coche ou décoche une option. Choisir un suivi coaching remplace l'autre. */
export function basculerPrestation(options: string[], id: string) {
  if (options.includes(id)) return options.filter((o) => o !== id);
  const gardees = COACHINGS.includes(id) ? options.filter((o) => !COACHINGS.includes(o)) : options;
  return [...gardees, id];
}

/** Liste d'options nettoyée (doublons, deux coachings) : le dernier choisi l'emporte. */
export const nettoyerPrestations = (options: string[]) =>
  [...new Set(options)].reduce<string[]>(basculerPrestation, []);

export const FAMILLES = [
  { nom: "Confort", tarif: "5 €/mois par option" },
  { nom: "Premium", tarif: "15 €/mois par option" },
] as const;

/* Accès au club. En ligne : QR code uniquement (décision du 18/12/2026), le badge
   se demande à l'accueil. QR code ou badge : compris dans le pack starter
   (décision du club du 27/11/2026 : même prix au départ).
   Remplacement en cas de perte, détérioration ou vol (article 3 du contrat) :
   badge 10 €, QR code 15 €. */
export const ACCES = [
  { id: "qr", nom: "QR code", remplacement: 1500 },
  { id: "badge", nom: "Badge physique", remplacement: 1000 },
] as const;

/* Horaires de l'accueil (réponse du club du 27/11/2026) : retrait du badge,
   rendez-vous coaching, questions. L'accès libre, lui, suit HORAIRES. */
export const ACCUEIL = [
  { jours: "Du lundi au vendredi", heures: "9h30-12h et 14h30-20h" },
  { jours: "Le samedi", heures: "9h30-12h" },
] as const;

/* Horaires d'accès libre du club, 7j/7 (heures pleines, heure de Paris) */
export const HORAIRES = { ouverture: 6, fermeture: 23 } as const;

/** Le club est-il ouvert à cet instant (heure de Paris) ? */
export function clubOuvert(maintenant = new Date()) {
  const h = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Paris" }).format(maintenant));
  return h >= HORAIRES.ouverture && h < HORAIRES.fermeture;
}

/* Frais fixes à la souscription. Le pack starter est payé en entier à
   l'inscription (décision du club du 27/11/2026).
   Composition À CONFIRMER par le club : frais d'inscription 14,90 € + QR code
   ou badge 10 € + séance coaching start 20 €. */
export const FRAIS = {
  packStarter: 4490,       // pack starter TTC, payé une fois
} as const;

/* Le pack starter tel qu'il est présenté au visiteur (composition à confirmer). */
export const PACK_STARTER = ["Frais d'inscription", "QR code ou badge", "Séance coaching start, à réserver à l'accueil"] as const;

/** 3990 -> "39,90 €" */
export const eur = (cts: number) =>
  (cts / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";


export type DureeId = (typeof DUREES)[number]["id"];
export type AccesId = (typeof ACCES)[number]["id"];

/** Mensualité et premier règlement d'une formule (même calcul partout). */
export function calculer(dureeId: DureeId, prestaIds: Iterable<string>, accesId: AccesId) {
  const ids = new Set(prestaIds);
  const duree = DUREES.find((d) => d.id === dureeId)!;
  const acces = ACCES.find((a) => a.id === accesId)!;
  const prestations = PRESTATIONS.filter((p) => ids.has(p.id));
  const nbConfort = prestations.filter((p) => p.famille === "Confort").length;
  const nbPremium = prestations.filter((p) => p.famille === "Premium").length;
  const mensualite = duree.mensuel + prestations.reduce((t, p) => t + p.mensuel, 0);
  return {
    duree,
    acces,
    prestations,
    nbConfort,
    nbPremium,
    mensualite,
    /** Débité le jour de l'inscription : 1re mensualité + pack starter.
        Le dépôt de garantie est une empreinte de carte à 0 € (rien n'est débité). */
    aujourdhui: mensualite + FRAIS.packStarter,
  };
}
