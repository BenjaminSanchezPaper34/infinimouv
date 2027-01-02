import type { Metadata } from "next";
import Motion from "@/components/Motion";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";
import Inscription from "@/components/inscription/Inscription";
import { MODE_INSCRIPTION } from "@/lib/boutique-deciplus";

/* ------------------------------------------------------------------
   PAGE NON PUBLIQUE : inscription en ligne (démonstration).
   Le visiteur compose sa formule, remplit le contrat et signe, sur une
   seule page. Pas de lien dans la nav ni le sitemap ; seul le « © » du
   footer y mène (bouton caché) tant que le club n'a pas tranché.
   ------------------------------------------------------------------ */

export const metadata: Metadata = {
  title: "Inscription en ligne à la salle de sport d'Agde",
  description:
    "Inscrivez-vous en ligne à Infini Mouv, salle de sport à Agde : choisissez votre formule et vos options, le prix s'affiche au fur et à mesure.",
  alternates: { canonical: "/inscription-en-ligne" },
  // Page publique depuis le 12/12/2026 (ouverture de la vente en ligne).
};

export default function InscriptionEnLigne() {
  return (
    <div className="site" id="top">
      <Motion />
      <NavFaithful />
      <main>
        <section className="section section--soft sim-page" aria-labelledby="sim-title">
          <div className="wrap">
            <h1 className="h-section" id="sim-title" style={{ textAlign: "center" }}>
              <span className="grad">Inscrivez-vous en ligne</span>
            </h1>
            <p className="svc-intro sim-intro">
              {MODE_INSCRIPTION === "boutique"
                ? "Composez votre formule, voyez ce que vous réglez aujourd'hui puis chaque mois, et terminez votre inscription sur l'espace membre sécurisé du club."
                : "Composez votre formule, voyez ce que vous réglez aujourd'hui puis chaque mois, et signez votre contrat depuis votre téléphone."}
            </p>
            <Inscription />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
