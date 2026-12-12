"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useConsent } from "@/components/Consent";
import { OFFRE, CLE_POPUP, popupDisponible, sollicitationEnCours, tempsFortEnCours, pageSansOffre } from "@/lib/offre";

/* Popup de la promotion en cours (configuration : lib/offre.ts).
   Revient à chaque nouvelle visite, même s'il a été fermé : la fermeture n'est
   retenue que pour la visite en cours (sessionStorage, demande de Benjamin du 02/12/2026).
   Coupé sur un format tant que son visuel n'est pas déposé. */
export const EVENT_FERME = "im-offer-popup-closed";

/* Délai avant apparition. Sur mobile l'écran est petit : on laisse le
   visiteur voir la page d'abord. */
const DELAI_MOBILE = 2600;
const DELAI_DESKTOP = 900;

export default function OfferPopup() {
  const [open, setOpen] = useState(false);
  const { pret } = useConsent();
  const chemin = usePathname();

  // Un temps fort avec visuel (soirée des 10 ans) remplace le popup du mois,
  // sur tous les formats et avec sa propre clé de mémorisation.
  const temps = typeof window === "undefined" ? null : tempsFortEnCours();
  const special = temps?.popup ?? null;
  // Temps fort sans visuel (bons cadeaux…) : popup texte aux couleurs du site.
  const texte = temps?.popupTexte ?? null;
  const cle = special ? special.cle : texte ? texte.cle : CLE_POPUP;

  useEffect(() => {
    if (!sollicitationEnCours() || !pret || pageSansOffre(chemin)) return;
    // Pas de sollicitation sur la page vers laquelle elle renvoie (bons cadeaux…).
    if (temps?.lien && window.location.pathname === temps.lien) return;
    if (!special && !texte && !popupDisponible()) return;
    try {
      if (sessionStorage.getItem(cle) === "closed") return; // déjà fermé pendant cette visite
    } catch {}
    const mobile = window.matchMedia("(max-width: 640px)").matches;
    const t = setTimeout(() => setOpen(true), mobile ? DELAI_MOBILE : DELAI_DESKTOP);
    return () => clearTimeout(t);
  }, [pret, cle, special, texte, chemin]);

  function close() {
    setOpen(false);
    try {
      sessionStorage.setItem(cle, "closed");
    } catch {}
    // Prévient le bandeau de rappel qu'il peut prendre le relais.
    window.dispatchEvent(new Event(EVENT_FERME));
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="offer"
      role="dialog"
      aria-modal="true"
      aria-label={texte ? texte.titre : special && temps ? temps.accroche : `Offre en cours : ${OFFRE.bandeau.accroche}`}
      onClick={close}
    >
      <div
        className={`offer__box${special ? " offer__box--portrait" : ""}${texte ? " offer__box--texte" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="offer__close" onClick={close} aria-label="Fermer">
          ×
        </button>
        {texte ? (
          <div className="offer-texte">
            <p className="offer-texte__surtitre">{texte.surtitre}</p>
            <p className="offer-texte__titre">{texte.titre}</p>
            <p className="offer-texte__texte">{texte.texte}</p>
            <a className="btn btn--light offer-texte__cta" href={texte.lien} onClick={close}>
              {texte.cta}
            </a>
          </div>
        ) : special ? (
          <a href={temps?.lien ?? "/"} className="offer__link" onClick={close}>
            <img src={special.visuel} alt={special.alt} />
          </a>
        ) : (
          <a href="/#contact" className="offer__link" onClick={close}>
            {/* Portrait sur mobile, paysage sur desktop (WebP optimisés) */}
            <picture>
              <source media="(max-width: 640px)" srcSet={OFFRE.popup.visuelMobile} />
              <img src={OFFRE.popup.visuel} alt={OFFRE.popup.alt} />
            </picture>
          </a>
        )}
      </div>
    </div>
  );
}
