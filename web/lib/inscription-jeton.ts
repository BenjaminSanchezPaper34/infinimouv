/* ------------------------------------------------------------------
   Jeton signé du parcours de paiement CB.

   Le swagger Deciplus ne documente AUCUNE signature sur l'appel de
   notification (ni sur la page de retour). Pour ne pas accepter un
   appel forgé, on ajoute nous-mêmes à returnURL et notificationURL un
   paramètre `j` signé par HMAC-SHA256 avec un secret serveur :
     j = base64url(JSON) + "." + base64url(HMAC)
   Il lie l'appel à un panier précis et transporte la formule choisie,
   pour pouvoir écrire l'e-mail de bienvenue sans rien stocker.

   AUCUNE donnée personnelle dans le jeton (ni nom, ni e-mail, ni IBAN) :
   seulement des identifiants Deciplus et des codes d'offre. Le prénom et
   l'e-mail sont relus chez Deciplus (GET /members/{id}) au moment voulu.

   Secret : INSCRIPTION_JETON_SECRET, ou à défaut DECIPLUS_CLIENT_SECRET
   (dérivé, jamais transmis). Sans secret, pas de jeton (démonstration).
   ------------------------------------------------------------------ */

import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { ACCES_IDS, DUREES_IDS, MODES_IDS, OPTIONS_IDS, type AccesInscription, type DureeInscription, type ModeReglement, type OptionInscription } from "./inscription-dossier";

export type JetonPaiement = {
  /** Identifiant du panier Deciplus. */
  cartId: number;
  /** Identifiant de la fiche adhérent Deciplus. */
  membreId: number;
  duree: DureeInscription;
  options: OptionInscription[];
  acces: AccesInscription;
  mode: ModeReglement;
  /** Montant attendu aujourd'hui, en centimes (pour l'e-mail). */
  montantCts: number;
  /** Émission (ms). */
  emisA: number;
};

/** Durée de validité : large, une notification peut arriver tard. */
const VALIDITE_MS = 14 * 24 * 60 * 60 * 1000;

function secret(): Buffer | null {
  const brut = process.env.INSCRIPTION_JETON_SECRET || process.env.DECIPLUS_CLIENT_SECRET;
  if (!brut) return null;
  // Dérivation : on ne signe jamais directement avec le secret partenaire Deciplus.
  return createHmac("sha256", brut).update("infini-mouv/jeton-paiement/v1").digest();
}

const signer = (charge: string, cle: Buffer) => createHmac("sha256", cle).update(charge).digest("base64url");

/** Fabrique le jeton, ou null si aucun secret n'est disponible. */
export function creerJeton(j: Omit<JetonPaiement, "emisA">): string | null {
  const cle = secret();
  if (!cle) return null;
  const compact = { c: j.cartId, m: j.membreId, d: j.duree, o: j.options, a: j.acces, p: j.mode, t: j.montantCts, e: Date.now() };
  const charge = Buffer.from(JSON.stringify(compact), "utf8").toString("base64url");
  return `${charge}.${signer(charge, cle)}`;
}

/** Vérifie la signature et la fraîcheur ; renvoie le contenu ou null. */
export function lireJeton(brut: string | null | undefined): JetonPaiement | null {
  const cle = secret();
  if (!cle || !brut || brut.length > 2000) return null;
  const [charge, sig] = brut.split(".");
  if (!charge || !sig) return null;
  const attendu = Buffer.from(signer(charge, cle));
  const recu = Buffer.from(sig);
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) return null;
  try {
    const o = JSON.parse(Buffer.from(charge, "base64url").toString("utf8")) as Record<string, unknown>;
    const jeton: JetonPaiement = {
      cartId: Number(o.c),
      membreId: Number(o.m),
      duree: o.d as DureeInscription,
      options: Array.isArray(o.o) ? (o.o as OptionInscription[]) : [],
      acces: o.a as AccesInscription,
      mode: o.p as ModeReglement,
      montantCts: Number(o.t) || 0,
      emisA: Number(o.e),
    };
    const valide =
      Number.isInteger(jeton.cartId) && jeton.cartId > 0 &&
      Number.isInteger(jeton.membreId) && jeton.membreId > 0 &&
      (DUREES_IDS as readonly string[]).includes(jeton.duree) &&
      (ACCES_IDS as readonly string[]).includes(jeton.acces) &&
      (MODES_IDS as readonly string[]).includes(jeton.mode) &&
      jeton.options.every((x) => (OPTIONS_IDS as readonly string[]).includes(x)) &&
      Date.now() - jeton.emisA < VALIDITE_MS;
    return valide ? jeton : null;
  } catch {
    return null;
  }
}

/** Ajoute `j=<jeton>` à une adresse (qui peut déjà avoir des paramètres). */
export function avecJeton(url: string, jeton: string | null): string {
  if (!jeton) return url;
  const u = new URL(url);
  u.searchParams.set("j", jeton);
  return u.toString();
}
