/* ------------------------------------------------------------------
   POST /api/resiliation : demande de résiliation en ligne
   (article L215-1-1 du Code de la consommation).

   1. contrôle les champs (identité, contact, date d'effet, confirmation) ;
   2. horodate la réception (heure de Paris) et attribue une référence ;
   3. envoie la demande au club (RESILIATION_DESTINATAIRE, défaut
      agde@infini-mouv.fr), avec l'adresse de l'adhérent en « répondre à » ;
   4. envoie l'accusé de réception à l'adhérent.

   Sans clé d'envoi : démonstration, rien ne part, { ok: true, demo: true }.
   Si l'e-mail au club échoue, la demande n'est PAS considérée comme reçue
   (502) : la page invite alors à appeler ou écrire au club.
   Journaux : jamais l'identité ni les coordonnées, seulement la référence.
   ------------------------------------------------------------------ */

import { randomBytes } from "node:crypto";
import { CLUB_EMAIL, emailsEnDemo, envoyerEmail } from "@/lib/emails/envoi";
import { emailResiliationAccuse, emailResiliationClub, type DemandeResiliation } from "@/lib/emails/resiliation";
import { controlerResiliation, lireResiliation } from "@/lib/resiliation";

const json = (corps: unknown, statut = 200) => Response.json(corps, { status: statut, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 20_000) return json({ ok: false, message: "Demande trop longue." }, 413);

  let brut: unknown;
  try {
    brut = await request.json();
  } catch {
    return json({ ok: false, message: "Demande illisible." }, 400);
  }

  // Champ piège invisible : rempli par un robot, jamais par un humain.
  if (brut && typeof brut === "object" && typeof (brut as Record<string, unknown>).site === "string" && (brut as Record<string, string>).site.trim()) {
    return json({ ok: true, demo: true });
  }

  const f = lireResiliation(brut);
  const erreurs = controlerResiliation(f);
  if (Object.keys(erreurs).length) return json({ ok: false, erreurs }, 400);

  /* Horodatage de réception (preuve) et référence lisible. */
  const maintenant = new Date();
  const recuLe = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full", timeStyle: "short" }).format(maintenant).replace(":", " h ");
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(maintenant).replace(/-/g, "");
  const reference = `RES-${jour}-${randomBytes(3).toString("hex").toUpperCase()}`;

  const demande: DemandeResiliation = { reference, recuLe, ...f, effet: f.effet === "date" ? f.date : "plus-tot" };

  if (emailsEnDemo()) return json({ ok: true, demo: true, reference, recuLe });

  /* 3. Au club : c'est cet envoi qui fait foi de la réception. */
  const club = emailResiliationClub(demande);
  const envoiClub = await envoyerEmail({
    a: (process.env.RESILIATION_DESTINATAIRE || CLUB_EMAIL).split(",").map((s) => s.trim()).filter(Boolean),
    sujet: club.sujet,
    html: club.html,
    texte: club.texte,
    repondreA: f.email,
    idempotence: `resiliation-club-${reference}`,
  });
  if (!envoiClub.ok) {
    console.error(`[resiliation] ${reference} : envoi au club refusé (${envoiClub.statut})`);
    return json({ ok: false, message: "Votre demande n'a pas pu être transmise. Réessayez dans quelques minutes, ou écrivez à agde@infini-mouv.fr." }, 502);
  }

  /* 4. Accusé de réception à l'adhérent. */
  const accuse = emailResiliationAccuse(demande);
  const envoiAccuse = await envoyerEmail({
    a: f.email,
    sujet: accuse.sujet,
    html: accuse.html,
    texte: accuse.texte,
    idempotence: `resiliation-accuse-${reference}`,
  });
  if (!envoiAccuse.ok) console.warn(`[resiliation] ${reference} : accusé non envoyé (${envoiAccuse.statut})`);

  console.info(`[resiliation] ${reference} : demande transmise`);
  return json({ ok: true, reference, recuLe, accuse: envoiAccuse.ok });
}
