"use client";

import { useEffect, useState } from "react";

/* ------------------------------------------------------------------
   Titre du hero : le slogan se transforme en vœux, ligne par ligne.
   - Le slogan est toujours dans le HTML (référencement, lecteurs d'écran) ;
     les vœux sont ajoutés côté navigateur et purement décoratifs.
   - Ils disparaissent seuls après FIN_VOEUX : rien à retirer à la main.
   - L'animation est en CSS (.hero__ligne dans globals.css).
   ------------------------------------------------------------------ */
const FIN_VOEUX = new Date("2027-02-01T00:00:00+01:00");

const LIGNES = [
  { slogan: "Trouvez", voeux: "Meilleurs" },
  { slogan: "votre vraie", voeux: "vœux" },
  { slogan: "nature", voeux: "pour 2027" },
];

export default function HeroTitre() {
  const [voeux, setVoeux] = useState(false);

  useEffect(() => {
    // Date lue après l'affichage : la page est générée à l'avance.
    const id = window.setTimeout(() => setVoeux(new Date() < FIN_VOEUX), 0);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <h1 className={`hero__title${voeux ? " a-voeux" : ""}`}>
      {LIGNES.map((l) => (
        <span className="hero__ligne" key={l.slogan}>
          <span className="hero__slogan">{l.slogan} </span>
          {voeux && (
            <span className="hero__voeux" aria-hidden="true">
              {l.voeux}
            </span>
          )}
        </span>
      ))}
      {/* intention locale pour les moteurs, invisible à l'écran */}
      <span className="sr-only"> : Infini Mouv, salle de sport à Agde</span>
    </h1>
  );
}
