import type { Metadata } from "next";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";
import FormulaireResiliation from "@/components/resiliation/FormulaireResiliation";

/* ------------------------------------------------------------------
   Résiliation en ligne (article L215-1-1 du Code de la consommation) :
   un contrat souscrit en ligne doit pouvoir être résilié en ligne,
   simplement. Lien permanent dans le pied de page de tout le site.
   Page utile mais sans intérêt de recherche : non indexée.
   ------------------------------------------------------------------ */

export const metadata: Metadata = {
  title: "Résilier mon abonnement",
  description: "Demandez la résiliation de votre abonnement Infini Mouv en ligne et recevez un accusé de réception par e-mail.",
  alternates: { canonical: "/resilier-mon-abonnement" },
  robots: { index: false, follow: true },
};

export default function ResilierMonAbonnement() {
  return (
    <div className="site" id="top">
      <NavFaithful />
      <main>
        <section className="section legal" aria-labelledby="resil-titre">
          <div className="wrap legal__in">
            <h1 className="h-section" id="resil-titre"><span className="grad">Résilier mon abonnement</span></h1>
            <p className="legal__chapo">
              Remplissez ce formulaire pour demander la résiliation de votre abonnement. Vous recevez aussitôt
              un accusé de réception par e-mail, avec la date et l&apos;heure de votre demande. Le club vous
              confirme ensuite par écrit la date à laquelle votre contrat prend fin.
            </p>
            <FormulaireResiliation />
            <p className="resil__autre">
              Vous préférez un autre moyen ? Écrivez à <a href="mailto:agde@infini-mouv.fr">agde@infini-mouv.fr</a>,
              appelez le <a href="tel:+33986673838">09 86 67 38 38</a> ou passez à l&apos;accueil.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
