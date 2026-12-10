/* Relevé mensuel des ventes en ligne : fabrication du PDF (pour le comptable) et du CSV
   (même contenu, lisible par Excel en français : séparateur « ; », encodage UTF-8 avec BOM).
   Police Helvetica standard (jeu WinAnsi) : accents et « € » passent, mais pas les espaces
   insécables fines d'Intl, d'où le formatage des montants fait à la main. */

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { LOGO_PNG_BASE64 } from "./logo";
import type { Releve } from "./donnees";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const TVA = 0.2; // abonnements et bons de la salle : TVA 20 %, prix affichés TTC

/* Couleurs de la charte (vert du site, encre sombre) */
const VERT = rgb(0x3f / 255, 0x9e / 255, 0x1f / 255);
const VERT_FONCE = rgb(0x1f / 255, 0x4d / 255, 0x14 / 255);
const ENCRE = rgb(0.13, 0.13, 0.13);
const GRIS = rgb(0.42, 0.42, 0.42);
const FILET = rgb(0.85, 0.85, 0.85);
const FOND = rgb(0.95, 0.97, 0.94);

export const nomMois = (r: Releve) => `${MOIS[r.mois - 1]} ${r.annee}`;

/* 1234,5 € → « 1 234,50 € » (espace normale, compatible WinAnsi) */
export function euros(centimes: number): string {
  const neg = centimes < 0;
  const v = Math.abs(Math.round(centimes));
  const ent = Math.floor(v / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${neg ? "-" : ""}${ent},${(v % 100).toString().padStart(2, "0")} €`;
}
const ht = (ttc: number) => Math.round(ttc / (1 + TVA));
const jour = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);

/* Remplace tout caractère hors WinAnsi (emoji, guillemets exotiques…) pour ne pas faire planter pdf-lib. */
function propre(t: string): string {
  return t
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[  ]/g, " ")
    .replace(/[^\x20-\x7E -ÿ€]/g, "");
}

export function totaux(r: Releve) {
  const ttc = r.ventes.reduce((s, v) => s + v.ttc, 0);
  const rembourse = r.remboursements.reduce((s, v) => s + v.montant, 0);
  const net = ttc - rembourse;
  const frais = r.ventes.reduce((s, v) => s + v.frais, 0) + r.remboursements.reduce((s, v) => s + v.frais, 0) + r.autresFrais;
  return { ttc, rembourse, netTtc: net, ht: ht(net), tva: net - ht(net), frais, vire: r.virements.reduce((s, v) => s + v.montant, 0) };
}

export async function fabriquerPdf(r: Releve): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Relevé des ventes en ligne - ${nomMois(r)}`);
  doc.setAuthor("Infini Mouv");
  const f = await doc.embedFont(StandardFonts.Helvetica);
  const fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const logo = await doc.embedPng(Uint8Array.from(Buffer.from(LOGO_PNG_BASE64, "base64")));

  const L = 595.28, H = 841.89, M = 42; // A4 portrait, marges
  let page: PDFPage = doc.addPage([L, H]);
  let y = H - M;

  const texte = (t: string, x: number, yy: number, taille = 9, police: PDFFont = f, couleur = ENCRE) =>
    page.drawText(propre(t), { x, y: yy, size: taille, font: police, color: couleur });
  const aDroite = (t: string, xDroite: number, yy: number, taille = 9, police: PDFFont = f, couleur = ENCRE) =>
    texte(t, xDroite - police.widthOfTextAtSize(propre(t), taille), yy, taille, police, couleur);
  const coupe = (t: string, largeur: number, taille = 9, police: PDFFont = f) => {
    let s = propre(t);
    while (s.length > 1 && police.widthOfTextAtSize(s, taille) > largeur) s = s.slice(0, -1);
    return s.length < propre(t).length ? s.slice(0, -1) + "." : s;
  };

  /* En-tête */
  const lw = 190, lh = (logo.height / logo.width) * lw;
  page.drawImage(logo, { x: M, y: y - lh, width: lw, height: lh });
  aDroite("Relevé des ventes en ligne", L - M, y - 10, 15, fb, VERT_FONCE);
  aDroite(nomMois(r).replace(/^./, (c) => c.toUpperCase()), L - M, y - 28, 12, f, ENCRE);
  y -= Math.max(lh, 34) + 14;
  texte("BODY CONCEPT (SAS), Infini Mouv · 4 avenue du 11 Novembre 1918, 34300 Agde · TVA FR34821761277", M, y, 8, f, GRIS);
  y -= 12;
  texte("Paiements par carte encaissés sur le site (bons cadeaux). Les ventes faites à l'accueil restent dans Deciplus.", M, y, 8, f, GRIS);
  y -= 22;

  /* Synthèse */
  const t = totaux(r);
  const cases: [string, string][] = [
    ["Ventes TTC", euros(t.ttc)],
    ["Remboursements", euros(t.rembourse)],
    ["Net HT", euros(t.ht)],
    ["TVA 20 %", euros(t.tva)],
    ["Frais Stripe", euros(t.frais)],
    ["Virements reçus", euros(t.vire)],
  ];
  const cw = (L - 2 * M - 5 * 6) / 6, ch = 44;
  cases.forEach(([lib, val], i) => {
    const x = M + i * (cw + 6);
    page.drawRectangle({ x, y: y - ch, width: cw, height: ch, color: FOND });
    texte(lib, x + 7, y - 15, 7.5, f, GRIS);
    texte(val, x + 7, y - 33, 11, fb, i === 0 ? VERT_FONCE : ENCRE);
  });
  y -= ch + 26;

  /* Tableau des ventes */
  const cols = [
    { t: "Date", x: M, w: 52 },
    { t: "N° de reçu", x: M + 54, w: 62 },
    { t: "Formule", x: M + 118, w: 120 },
    { t: "Bénéficiaire", x: M + 240, w: 100 },
    { t: "TTC", x: M + 342, w: 52, d: true },
    { t: "HT", x: M + 396, w: 52, d: true },
    { t: "TVA", x: M + 450, w: 30, d: true },
    { t: "Frais", x: M + 482, w: 25, d: true },
  ];
  const enteteTableau = (titre: string) => {
    texte(titre, M, y, 11, fb, VERT_FONCE);
    y -= 16;
    page.drawRectangle({ x: M, y: y - 5, width: L - 2 * M, height: 17, color: VERT });
    for (const c of cols) c.d ? aDroite(c.t, c.x + c.w, y, 8, fb, rgb(1, 1, 1)) : texte(c.t, c.x + 3, y, 8, fb, rgb(1, 1, 1));
    y -= 18;
  };
  const sautSiBesoin = (titre: string) => {
    if (y < M + 60) {
      page = doc.addPage([L, H]);
      y = H - M;
      enteteTableau(`${titre} (suite)`);
    }
  };

  enteteTableau("Ventes du mois");
  if (r.ventes.length === 0) {
    texte("Aucune vente en ligne ce mois-ci.", M + 3, y, 9, f, GRIS);
    y -= 16;
  }
  for (const v of r.ventes) {
    sautSiBesoin("Ventes du mois");
    const ligne = [
      jour(v.date),
      v.recu,
      coupe(v.formule, cols[2].w - (v.rembourse ? 36 : 4)) + (v.rembourse ? " (remb.)" : ""),
      coupe(v.beneficiaire || v.acheteur, cols[3].w - 4),
      euros(v.ttc),
      euros(ht(v.ttc)),
      euros(v.ttc - ht(v.ttc)).replace(" €", ""),
      euros(v.frais).replace(" €", ""),
    ];
    cols.forEach((c, i) => (c.d ? aDroite(ligne[i], c.x + c.w, y, 8) : texte(ligne[i], c.x + 3, y, 8)));
    page.drawLine({ start: { x: M, y: y - 5 }, end: { x: L - M, y: y - 5 }, thickness: 0.5, color: FILET });
    y -= 16;
  }

  /* Remboursements et virements */
  const bloc = (titre: string, lignes: [string, string, string][], vide: string) => {
    y -= 10;
    sautSiBesoin(titre);
    texte(titre, M, y, 11, fb, VERT_FONCE);
    y -= 16;
    if (lignes.length === 0) {
      texte(vide, M + 3, y, 9, f, GRIS);
      y -= 16;
      return;
    }
    for (const [a, b, c] of lignes) {
      sautSiBesoin(titre);
      texte(a, M + 3, y, 8);
      texte(b, M + 70, y, 8);
      aDroite(c, M + 300, y, 8);
      page.drawLine({ start: { x: M, y: y - 5 }, end: { x: M + 300, y: y - 5 }, thickness: 0.5, color: FILET });
      y -= 16;
    }
  };
  bloc(
    "Remboursements",
    r.remboursements.map((x) => [jour(x.date), x.recu ? `Reçu ${x.recu}` : "Remboursement", euros(x.montant)]),
    "Aucun remboursement ce mois-ci.",
  );
  bloc(
    "Virements Stripe vers le compte bancaire",
    r.virements.map((x) => [jour(x.date), x.statut === "paid" ? "Versé" : "En cours", euros(x.montant)]),
    "Aucun virement ce mois-ci (Stripe vire le solde automatiquement dès qu'il est positif).",
  );

  /* Pied de page sur chaque page */
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    p.drawText(propre(`Relevé généré automatiquement le ${jour(new Date())} · Montants HT et TVA calculés à 20 % sur les prix TTC · Page ${i + 1}/${pages.length}`), {
      x: M,
      y: 24,
      size: 7,
      font: f,
      color: GRIS,
    });
  });

  return doc.save();
}

/* Même contenu en CSV pour Excel (français) */
export function fabriquerCsv(r: Releve): string {
  const c = (n: number) => (n / 100).toFixed(2).replace(".", ",");
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const lignes = [["Date", "N° de reçu", "Formule", "Bénéficiaire", "Acheteur", "TTC", "HT", "TVA", "Frais Stripe", "Remboursé"].join(";")];
  for (const v of r.ventes)
    lignes.push([jour(v.date), v.recu, q(v.formule), q(v.beneficiaire), q(v.acheteur), c(v.ttc), c(ht(v.ttc)), c(v.ttc - ht(v.ttc)), c(v.frais), c(v.rembourse)].join(";"));
  const t = totaux(r);
  lignes.push("", ["Totaux", "", "", "", "", c(t.ttc), "", "", c(t.frais), c(t.rembourse)].join(";"));
  lignes.push(["Total net HT", c(t.ht)].join(";"), ["TVA 20 %", c(t.tva)].join(";"), ["Virements reçus", c(t.vire)].join(";"));
  return "﻿" + lignes.join("\r\n");
}
