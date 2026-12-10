/* ------------------------------------------------------------------
   Gabarit commun des e-mails Infini Mouv.

   Les messageries ne lisent ni les variables CSS ni les feuilles de
   style externes : mise en page en tableaux, styles en ligne, polices
   système. Les couleurs reprennent la charte (tokens --im-* de
   app/globals.css), recopiées ici une seule fois dans COULEURS.

   Ce fichier est pur (aucun accès réseau) : il ne fait que fabriquer
   du HTML et du texte.
   ------------------------------------------------------------------ */

/** Charte du club, version e-mail (miroir de --im-lime, --im-green-solid, --im-ink...). */
export const COULEURS = {
  lime: "#9dd800",
  vert: "#3f9e1f",
  vertFonce: "#006935",
  encre: "#0c1410",
  encre2: "#1b2a22",
  gris: "#5a6b61",
  ligne: "#e4ebe6",
  papier: "#ffffff",
  papier2: "#f5f8f6",
} as const;

/** Coordonnées du club, reprises dans le pied de chaque e-mail. */
export const CLUB = {
  nom: "Infini Mouv",
  adresse: "4T avenue du 11 Novembre 1918, 34300 Agde",
  telephone: "09 86 67 38 38",
  telephoneLien: "+33986673838",
  email: "agde@infini-mouv.fr",
  site: "https://infini-mouv.fr",
} as const;

/** Horaires de l'accueil et de l'accès libre (alignés sur lib/grille.ts). */
export const HORAIRES_TEXTE = {
  accueil: ["Du lundi au vendredi : 9h30-12h et 14h30-20h", "Le samedi : 9h30-12h"],
  acces: "Accès libre de 6h à 23h, 7j/7",
} as const;

/** Échappe une valeur saisie par un visiteur avant de l'insérer dans le HTML. */
export function echapper(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const police = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

/** Titre de section dans le corps de l'e-mail. */
export function titre(t: string): string {
  return `<h2 style="${police}margin:28px 0 10px;font-size:15px;line-height:1.3;letter-spacing:.4px;text-transform:uppercase;color:${COULEURS.vertFonce};">${t}</h2>`;
}

/** Paragraphe courant (16 px minimum pour le confort de lecture sur téléphone). */
export function paragraphe(t: string): string {
  return `<p style="${police}margin:0 0 14px;font-size:16px;line-height:1.55;color:${COULEURS.encre2};">${t}</p>`;
}

/** Tableau « libellé / valeur » (récapitulatifs). */
export function tableau(lignes: [string, string][]): string {
  const tr = lignes
    .map(
      ([l, v], i) =>
        `<tr><td width="40%" style="${police}padding:11px 14px;font-size:15px;color:${COULEURS.gris};border-top:${i ? `1px solid ${COULEURS.ligne}` : "0"};vertical-align:top;">${l}</td>` +
        `<td style="${police}padding:11px 14px;font-size:15px;font-weight:700;color:${COULEURS.encre};border-top:${i ? `1px solid ${COULEURS.ligne}` : "0"};text-align:right;vertical-align:top;">${v}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;background:${COULEURS.papier2};border:1px solid ${COULEURS.ligne};border-radius:12px;margin:0 0 8px;">${tr}</table>`;
}

/** Liste numérotée d'étapes. */
export function etapes(items: { titre: string; texte: string }[]): string {
  const tr = items
    .map(
      (it, i) =>
        `<tr><td width="44" style="padding:0 0 16px;vertical-align:top;"><div style="${police}width:32px;height:32px;line-height:32px;border-radius:16px;background:${COULEURS.lime};color:${COULEURS.encre};text-align:center;font-weight:800;font-size:15px;">${i + 1}</div></td>` +
        `<td style="${police}padding:4px 0 16px;vertical-align:top;font-size:16px;line-height:1.5;color:${COULEURS.encre2};"><strong style="color:${COULEURS.encre};">${it.titre}</strong><br>${it.texte}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tr}</table>`;
}

/** Bouton (lien) aux couleurs du club, cible tactile confortable. */
export function bouton(texte: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 18px;"><tr><td style="border-radius:100px;background:${COULEURS.vertFonce};">` +
    `<a href="${href}" style="${police}display:inline-block;padding:14px 26px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:100px;">${texte}</a></td></tr></table>`;
}

/** Lien texte. */
export function lien(texte: string, href: string): string {
  return `<a href="${href}" style="color:${COULEURS.vertFonce};text-decoration:underline;">${texte}</a>`;
}

/** Enveloppe complète : bandeau, corps, pied avec les coordonnées du club.
    `apercu` est le texte affiché par les messageries à côté du sujet. */
export function enveloppe(o: { apercu: string; surtitre: string; titre: string; corps: string; piedSupplementaire?: string }): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${o.titre}</title>
</head>
<body style="margin:0;padding:0;background:${COULEURS.papier2};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${o.apercu}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COULEURS.papier2};">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${COULEURS.papier};border-radius:20px;overflow:hidden;border:1px solid ${COULEURS.ligne};">
    <tr><td style="background:${COULEURS.encre};padding:28px 28px 24px;">
      <p style="${police}margin:0 0 6px;font-size:14px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${COULEURS.lime};">${o.surtitre}</p>
      <h1 style="${police}margin:0;font-size:28px;line-height:1.15;font-weight:800;color:#ffffff;">${o.titre}</h1>
    </td></tr>
    <tr><td style="height:6px;background:${COULEURS.lime};background-image:linear-gradient(90deg,${COULEURS.lime},${COULEURS.vert});font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr><td style="padding:28px;">
      ${o.corps}
    </td></tr>
    <tr><td style="background:${COULEURS.papier2};padding:22px 28px;border-top:1px solid ${COULEURS.ligne};">
      <p style="${police}margin:0 0 6px;font-size:15px;font-weight:800;color:${COULEURS.encre};">${CLUB.nom}</p>
      <p style="${police}margin:0;font-size:14px;line-height:1.6;color:${COULEURS.gris};">
        ${CLUB.adresse}<br>
        <a href="tel:${CLUB.telephoneLien}" style="color:${COULEURS.vertFonce};text-decoration:none;">${CLUB.telephone}</a>
        &nbsp;·&nbsp;
        <a href="mailto:${CLUB.email}" style="color:${COULEURS.vertFonce};text-decoration:none;">${CLUB.email}</a>
      </p>
      ${o.piedSupplementaire ? `<p style="${police}margin:12px 0 0;font-size:13px;line-height:1.6;color:${COULEURS.gris};">${o.piedSupplementaire}</p>` : ""}
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

/** Pied de la version texte brut. */
export const PIED_TEXTE = [
  "",
  "--",
  CLUB.nom,
  CLUB.adresse,
  `${CLUB.telephone} · ${CLUB.email}`,
].join("\n");
