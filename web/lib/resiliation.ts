/* ------------------------------------------------------------------
   Demande de résiliation en ligne : type et contrôle partagés entre la
   page /resilier-mon-abonnement et la route /api/resiliation.
   Fichier PUR (aucun import serveur) : le serveur rejoue toujours le
   contrôle, on ne fait jamais confiance au navigateur.
   ------------------------------------------------------------------ */

export type FormulaireResiliation = {
  nom: string;
  prenom: string;
  email: string;
  tel: string;
  /** AAAA-MM-JJ */
  naissance: string;
  motif: string;
  /** « au plus tôt » ou date précise. */
  effet: "plus-tot" | "date";
  /** AAAA-MM-JJ, si effet = "date". */
  date: string;
  confirmation: boolean;
};

export const FORMULAIRE_VIDE: FormulaireResiliation = {
  nom: "", prenom: "", email: "", tel: "", naissance: "", motif: "", effet: "plus-tot", date: "", confirmation: false,
};

const texte = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Date du jour à Paris, AAAA-MM-JJ. */
export const aujourdhuiIso = (maintenant = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(maintenant);

/** Date AAAA-MM-JJ réelle (refuse le 31 février). */
function dateReelle(iso: string): boolean {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!r) return false;
  const d = new Date(Date.UTC(+r[1], +r[2] - 1, +r[3]));
  return d.getUTCFullYear() === +r[1] && d.getUTCMonth() === +r[2] - 1 && d.getUTCDate() === +r[3];
}

/** Transforme un JSON reçu (non fiable) en formulaire typé et borné. */
export function lireResiliation(brut: unknown): FormulaireResiliation {
  const o = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  return {
    nom: texte(o.nom, 80),
    prenom: texte(o.prenom, 80),
    email: texte(o.email, 120),
    tel: texte(o.tel, 25),
    naissance: texte(o.naissance, 10),
    motif: texte(o.motif, 1000),
    effet: o.effet === "date" ? "date" : "plus-tot",
    date: texte(o.date, 10),
    confirmation: o.confirmation === true,
  };
}

/** Contrôle complet : { champ: message }, vide si tout est bon. */
export function controlerResiliation(f: FormulaireResiliation, maintenant = new Date()): Record<string, string> {
  const e: Record<string, string> = {};
  const jour = aujourdhuiIso(maintenant);
  if (!f.prenom) e.prenom = "Indiquez votre prénom.";
  if (!f.nom) e.nom = "Indiquez votre nom.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Une adresse e-mail valide, pour recevoir l'accusé de réception.";
  if (!/^(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(f.tel)) e.tel = "Un numéro de téléphone valide, par exemple 06 12 34 56 78.";
  if (!dateReelle(f.naissance) || f.naissance >= jour || f.naissance < "1900-01-01") e.naissance = "Indiquez votre date de naissance.";
  if (f.effet === "date") {
    if (!dateReelle(f.date)) e.date = "Indiquez la date souhaitée.";
    else if (f.date < jour) e.date = "La date ne peut pas être passée.";
  }
  if (!f.confirmation) e.confirmation = "Cochez cette case pour confirmer votre demande.";
  return e;
}
