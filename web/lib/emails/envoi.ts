/* ------------------------------------------------------------------
   Envoi d'e-mails transactionnels (bienvenue, résiliation) par l'API
   HTTP du service d'envoi du club (compte dédié Infini Mouv, domaine
   infini-mouv.fr vérifié : voir PAPER34-DESIGN-KIT/EMAILS-FORMULAIRES.md).
   Aucune dépendance npm : un simple fetch.

   Variables d'environnement (clé collée dans Vercel par Benjamin) :
   - RESEND_API_KEY : clé d'envoi. À défaut, on reprend RESEND_NEWSLETTER_KEY,
     déjà posée pour la newsletter et le relevé mensuel (même compte).
   - EMAIL_EXPEDITEUR : expéditeur, défaut « Infini Mouv <bienvenue@infini-mouv.fr> ».
     L'adresse doit arriver dans une vraie boîte (alias Hostinger vers agde@).
   - EMAIL_REPONSE : adresse « répondre à » des e-mails adhérents, défaut agde@infini-mouv.fr.

   Sans clé : MODE DÉMONSTRATION, rien n'est envoyé, on renvoie
   { ok: true, demo: true }.

   Journaux : jamais le contenu ni l'adresse du destinataire, seulement
   le sujet générique et le statut HTTP.
   ------------------------------------------------------------------ */

import "server-only";

const API = "https://api.resend.com/emails";

export const CLUB_EMAIL = "agde@infini-mouv.fr";

/** Clé d'envoi, ou null en démonstration. */
function cle(): string | null {
  return process.env.RESEND_API_KEY || process.env.RESEND_NEWSLETTER_KEY || null;
}

/** Vrai tant qu'aucune clé d'envoi n'est posée. */
export function emailsEnDemo(): boolean {
  return cle() === null;
}

export const expediteur = () => process.env.EMAIL_EXPEDITEUR || "Infini Mouv <bienvenue@infini-mouv.fr>";
export const adresseReponse = () => process.env.EMAIL_REPONSE || CLUB_EMAIL;

export type Email = {
  a: string | string[];
  sujet: string;
  html: string;
  /** Version texte brut (lisibilité et délivrabilité). */
  texte: string;
  repondreA?: string;
  /** Clé d'idempotence : un second envoi avec la même clé dans les 24 h est ignoré
      par le service (évite le double e-mail de bienvenue retour + notification). */
  idempotence?: string;
};

export type ResultatEnvoi = { ok: true; demo?: boolean; id?: string } | { ok: false; statut: number };

export async function envoyerEmail(e: Email): Promise<ResultatEnvoi> {
  const k = cle();
  if (!k) return { ok: true, demo: true };

  const headers: Record<string, string> = { Authorization: `Bearer ${k}`, "Content-Type": "application/json" };
  if (e.idempotence) headers["Idempotency-Key"] = e.idempotence.slice(0, 256);

  try {
    const rep = await fetch(API, {
      method: "POST",
      headers,
      body: JSON.stringify({
        from: expediteur(),
        to: Array.isArray(e.a) ? e.a : [e.a],
        reply_to: e.repondreA || adresseReponse(),
        subject: e.sujet,
        html: e.html,
        text: e.texte,
      }),
      cache: "no-store",
    });
    if (!rep.ok) {
      console.error(`[email] envoi refusé (${rep.status})`);
      return { ok: false, statut: rep.status };
    }
    const corps = (await rep.json().catch(() => ({}))) as { id?: string };
    return { ok: true, id: corps.id };
  } catch {
    console.error("[email] service d'envoi injoignable");
    return { ok: false, statut: 0 };
  }
}
