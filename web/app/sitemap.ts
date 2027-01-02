import type { MetadataRoute } from "next";

const BASE = "https://infini-mouv.fr";

/* Pages proposées à Google, avec la date de leur dernière vraie modification :
   à mettre à jour quand le contenu d'une page change (une date toujours « du
   jour » finit par être ignorée). Les pages légales et la résiliation sont en
   noindex : elles n'ont rien à faire ici. */
const PAGES: [chemin: string, modifiee: string, priorite: number][] = [
  ["/", "2027-01-02", 1],
  ["/tarifs", "2026-12-29", 0.9],
  ["/cours-collectifs", "2026-12-28", 0.8],
  ["/services-equipements", "2026-12-28", 0.8],
  ["/inscription-en-ligne", "2027-01-02", 0.8],
  ["/offrir-la-salle", "2026-12-28", 0.8],
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(([chemin, modifiee, priority]) => ({
    url: `${BASE}${chemin}`,
    lastModified: modifiee,
    changeFrequency: "monthly",
    priority,
  }));
}
