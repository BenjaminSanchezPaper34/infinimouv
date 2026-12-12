"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useConsent } from "@/components/Consent";
import { EVENT_FERME } from "@/components/OfferPopup";
import { OFFRE, CLE_POPUP, CLE_BANDEAU, joursRestants, popupDisponible, sollicitationEnCours, tempsFortEnCours, pageSansOffre } from "@/lib/offre";

/* Bandeau de rappel de la promotion en cours (configuration : lib/offre.ts) —
   fixé en bas, fermable, s'éteint seul à la fin de l'offre. Revient à chaque nouvelle
   visite même s'il a été fermé (sessionStorage, demande de Benjamin du 02/12/2026).
   Une sollicitation à la fois : si le popup existe, le bandeau attend qu'il
   ait été fermé ; s'il n'y a pas (encore) de visuel, il s'affiche directement. */
export default function OfferBanner() {
  const [show, setShow] = useState(false);
  const { pret } = useConsent();
  const chemin = usePathname();

  // Un temps fort (soirée…) remplace le texte du mois, avec sa propre clé.
  const temps = typeof window === "undefined" ? null : tempsFortEnCours();
  const cle = temps ? `im-offer-banner-${temps.id}` : CLE_BANDEAU;

  useEffect(() => {
    if (!sollicitationEnCours() || !pret || pageSansOffre(chemin)) return;
    // Pas de sollicitation sur la page vers laquelle elle renvoie (bons cadeaux…).
    if (temps?.lien && window.location.pathname === temps.lien) return;
    try {
      if (sessionStorage.getItem(cle) === "closed") return; // déjà fermé pendant cette visite
      // Le bandeau attend la fermeture du popup en cours (soirée ou mois).
      const clePopup = temps?.popup?.cle ?? temps?.popupTexte?.cle ?? CLE_POPUP;
      const popupPossible = temps?.popup || temps?.popupTexte ? true : popupDisponible();
      if (!popupPossible || sessionStorage.getItem(clePopup) === "closed") {
        setShow(true);
        return;
      }
    } catch {
      setShow(true);
      return;
    }
    const onFerme = () => setShow(true);
    window.addEventListener(EVENT_FERME, onFerme);
    return () => window.removeEventListener(EVENT_FERME, onFerme);
  }, [pret, cle, chemin]);

  if (!show) return null;

  // Calculé côté client uniquement (le bandeau n'est jamais rendu au serveur).
  const j = joursRestants();
  const compteur = j === 1 ? "Dernier jour" : `Encore ${j} jours`;

  function close() {
    setShow(false);
    try {
      sessionStorage.setItem(cle, "closed");
    } catch {}
  }

  return (
    <div className="offer-banner" role="region" aria-label="Offre en cours">
      {temps ? (
        <a href={temps.lien} className="offer-banner__text">
          {temps.accroche}&nbsp;: <strong>{temps.offre}</strong> {temps.condition}
          <span className="offer-banner__code">{temps.pastille}</span>
        </a>
      ) : (
        <a href="/tarifs" className="offer-banner__text">
          {OFFRE.bandeau.accroche}&nbsp;: <strong>{OFFRE.bandeau.offre}</strong>{" "}
          {OFFRE.bandeau.condition}
          <span className="offer-banner__code">
            {compteur} · jusqu&apos;au {OFFRE.finLibelle}
          </span>
        </a>
      )}
      <button className="offer-banner__close" onClick={close} aria-label="Fermer le bandeau">
        ×
      </button>
    </div>
  );
}
