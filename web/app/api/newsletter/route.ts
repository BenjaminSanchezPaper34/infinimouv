/* Inscription à la lettre d'information (formulaire du pied de page).
   Enregistre l'adresse dans le compte d'envoi dédié d'Infini Mouv, avec sa provenance :
   - segment « Newsletter » : la liste d'envoi générale ;
   - segment « Inscrits du site » : uniquement les adresses venues de ce formulaire ;
   - propriétés inscription_site_page / inscription_site_date : la page et le jour de l'inscription.
   Variables Vercel (clé collée par Benjamin, jamais dans le code) :
   RESEND_NEWSLETTER_KEY, RESEND_SEGMENT_NEWSLETTER, RESEND_SEGMENT_SITE. */

const API = "https://api.resend.com";
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function appel(chemin: string, methode: string, cle: string, corps?: unknown) {
  return fetch(API + chemin, {
    method: methode,
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  });
}

export async function POST(req: Request) {
  const cle = process.env.RESEND_NEWSLETTER_KEY;
  const segNewsletter = process.env.RESEND_SEGMENT_NEWSLETTER;
  const segSite = process.env.RESEND_SEGMENT_SITE;
  if (!cle || !segNewsletter || !segSite) {
    return Response.json({ ok: false, erreur: "indisponible" }, { status: 503 });
  }

  let donnees: { email?: unknown; prenom?: unknown; page?: unknown; site?: unknown };
  try {
    donnees = await req.json();
  } catch {
    return Response.json({ ok: false, erreur: "requete" }, { status: 400 });
  }

  // Champ piège invisible : un robot le remplit, un humain non. On répond « ok » sans rien enregistrer.
  if (typeof donnees.site === "string" && donnees.site.trim() !== "") {
    return Response.json({ ok: true });
  }

  const email = typeof donnees.email === "string" ? donnees.email.trim().toLowerCase() : "";
  if (!EMAIL_OK.test(email) || email.length > 320) {
    return Response.json({ ok: false, erreur: "email" }, { status: 400 });
  }
  const prenom = typeof donnees.prenom === "string" ? donnees.prenom.trim().slice(0, 60) : "";
  const page = typeof donnees.page === "string" && donnees.page.startsWith("/") ? donnees.page.slice(0, 120) : "/";
  const proprietes = {
    inscription_site_page: page,
    inscription_site_date: new Date().toISOString().slice(0, 10),
  };

  // 1. Nouvelle adresse : création directe dans les deux segments.
  const creation = await appel("/contacts", "POST", cle, {
    email,
    ...(prenom ? { first_name: prenom } : {}),
    unsubscribed: false,
    properties: proprietes,
    segments: [{ id: segNewsletter }, { id: segSite }],
  });
  if (creation.ok) return Response.json({ ok: true });

  // 2. Adresse déjà connue (adhérent importé, ancienne inscription) : on la réabonne
  //    (l'inscription est un consentement explicite), on note la provenance et on l'ajoute aux segments.
  const chemin = `/contacts/${encodeURIComponent(email)}`;
  const maj = await appel(chemin, "PATCH", cle, {
    ...(prenom ? { first_name: prenom } : {}),
    unsubscribed: false,
    properties: proprietes,
  });
  if (!maj.ok) {
    console.error("newsletter: création", creation.status, await creation.text(), "| maj", maj.status, await maj.text());
    return Response.json({ ok: false, erreur: "envoi" }, { status: 502 });
  }
  await Promise.all([
    appel(`${chemin}/segments/${segNewsletter}`, "POST", cle),
    appel(`${chemin}/segments/${segSite}`, "POST", cle),
  ]);
  return Response.json({ ok: true });
}
