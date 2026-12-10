/* ------------------------------------------------------------------
   Envoi de l'e-mail de bienvenue, partagé par :
   - la route /api/inscription (rien à payer par carte, ou démonstration) ;
   - la page /inscription-en-ligne/retour (paiement CB confirmé) ;
   - le webhook /api/inscription/notification (visiteur non revenu).
   La clé d'idempotence `bienvenue-panier-<cartId>` évite le double envoi
   quand la page de retour ET la notification constatent le paiement.
   ------------------------------------------------------------------ */

import "server-only";
import { lireMembre } from "@/lib/deciplus";
import type { JetonPaiement } from "@/lib/inscription-jeton";
import { emailBienvenue, type DonneesBienvenue } from "./bienvenue";
import { envoyerEmail, type ResultatEnvoi } from "./envoi";

/** Envoie l'e-mail de bienvenue à une adresse connue. */
export async function envoyerBienvenue(email: string, d: DonneesBienvenue, idempotence?: string): Promise<ResultatEnvoi> {
  const m = emailBienvenue(d);
  return envoyerEmail({ a: email, sujet: m.sujet, html: m.html, texte: m.texte, idempotence });
}

/** Après un paiement CB confirmé : relit le prénom et l'e-mail chez Deciplus,
    puis envoie. Ne lève jamais d'erreur (l'inscription est déjà faite). */
export async function bienvenueApresPaiement(j: JetonPaiement, site: string, montantRegleCts?: number): Promise<void> {
  try {
    const membre = await lireMembre(j.membreId);
    if (!membre) {
      console.warn(`[bienvenue] membre introuvable pour le panier ${j.cartId}`);
      return;
    }
    const r = await envoyerBienvenue(
      membre.email,
      { prenom: membre.prenom, duree: j.duree, options: j.options, acces: j.acces, mode: j.mode, montantRegleCts: montantRegleCts ?? (j.montantCts || undefined), site },
      `bienvenue-panier-${j.cartId}`,
    );
    if (!r.ok) console.warn(`[bienvenue] non envoyé pour le panier ${j.cartId} (${r.statut})`);
  } catch {
    console.warn(`[bienvenue] échec pour le panier ${j.cartId}`);
  }
}
