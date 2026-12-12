/* Relevé mensuel des ventes en ligne, envoyé automatiquement le 1er de chaque mois (planification
   « releve-mensuel » dans vercel.json) : PDF + CSV des ventes Stripe du mois écoulé, par mail.

   Variables Vercel :
   - STRIPE_RELEVE_KEY : clé Stripe restreinte, lecture seule (collée par Benjamin) ;
   - RESEND_NEWSLETTER_KEY : clé d'envoi du compte Infini Mouv (déjà utilisée par la newsletter) ;
   - CRON_SECRET : secret que Vercel envoie à chaque déclenchement planifié ;
   - RELEVE_DESTINATAIRES : adresses séparées par des virgules (défaut : agde@infini-mouv.fr) ;
   - RELEVE_COPIE : copie cachée facultative (aucune par défaut : Cyril a demandé à être seul destinataire, 10/12/2026) ;
   - RELEVE_TEST : adresse des envois d'essai (défaut : contact@paper34.fr).

   Essais à la main (même secret, passé en paramètre) :
   /api/releve-mensuel?cle=…&mois=2026-12&apercu=1  → affiche le PDF sans rien envoyer
   /api/releve-mensuel?cle=…&mois=2026-12&test=1    → envoie seulement à l'adresse d'essai (Benjamin) */

import { lireReleve, moisPrecedent } from "@/lib/releve/donnees";
import { euros, fabriquerCsv, fabriquerPdf, nomMois, totaux } from "@/lib/releve/documents";

export const maxDuration = 60;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const secret = process.env.CRON_SECRET;
  const fourni = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? url.searchParams.get("cle");
  if (!secret || fourni !== secret) return new Response("Non autorisé", { status: 401 });

  const cleStripe = process.env.STRIPE_RELEVE_KEY;
  const cleResend = process.env.RESEND_NEWSLETTER_KEY;
  if (!cleStripe || !cleResend) return new Response("Variables manquantes", { status: 503 });

  // Mois demandé (essais) ou mois écoulé (envoi planifié)
  const demande = url.searchParams.get("mois")?.match(/^(\d{4})-(\d{2})$/);
  const { annee, mois } = demande ? { annee: Number(demande[1]), mois: Number(demande[2]) } : moisPrecedent();

  const releve = await lireReleve(cleStripe, annee, mois);
  const pdf = await fabriquerPdf(releve);
  const nomFichier = `releve-ventes-en-ligne-${annee}-${String(mois).padStart(2, "0")}`;

  if (url.searchParams.get("apercu")) {
    return new Response(Buffer.from(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nomFichier}.pdf"` },
    });
  }

  const test = Boolean(url.searchParams.get("test"));
  const liste = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);
  const copie = liste(process.env.RELEVE_COPIE ?? "");
  const destinataires = test
    ? liste(process.env.RELEVE_TEST ?? "contact@paper34.fr")
    : liste(process.env.RELEVE_DESTINATAIRES ?? "agde@infini-mouv.fr");

  const t = totaux(releve);
  const periode = nomMois(releve);
  const resume =
    releve.ventes.length === 0
      ? "Aucune vente en ligne ce mois-ci."
      : `${releve.ventes.length} vente${releve.ventes.length > 1 ? "s" : ""} en ligne pour ${euros(t.netTtc)} TTC (dont ${euros(t.tva)} de TVA).`;

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#222">
<p>Bonjour,</p>
<p>Voici le relevé des ventes en ligne d'Infini Mouv pour <strong>${periode}</strong> (bons cadeaux payés sur le site).</p>
<p>${resume}</p>
<p>Le détail est dans le PDF joint, à transmettre au comptable. Le même relevé est joint en fichier Excel (CSV).</p>
<p style="color:#666;font-size:13px">Relevé envoyé automatiquement le 1er de chaque mois. Les ventes faites à l'accueil restent dans Deciplus.</p>
</div>`;

  const envoi = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cleResend}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Infini Mouv <releves@infini-mouv.fr>",
      to: destinataires,
      ...(test || copie.length === 0 ? {} : { bcc: copie }),
      reply_to: "contact@paper34.fr",
      subject: `${test ? "[ESSAI] " : ""}Relevé des ventes en ligne : ${periode}`,
      html,
      attachments: [
        { filename: `${nomFichier}.pdf`, content: Buffer.from(pdf).toString("base64") },
        { filename: `${nomFichier}.csv`, content: Buffer.from(fabriquerCsv(releve), "utf8").toString("base64") },
      ],
    }),
  });
  if (!envoi.ok) return new Response(`Envoi refusé : ${await envoi.text()}`, { status: 502 });
  return Response.json({ ok: true, periode, destinataires, ventes: releve.ventes.length });
}
