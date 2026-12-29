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
            {/* Rappel des règles du contrat (articles 5, 11.1 et 11.3), exceptions comprises */}
            <div className="resil__regles">
              <h2>À savoir avant de résilier</h2>
              <ul>
                <li><strong>Votre engagement reste dû.</strong> Si votre période d&apos;engagement est en cours, la résiliation prend effet selon les conditions de votre contrat, et non le jour de votre demande.</li>
                <li><strong>Un préavis d&apos;un mois s&apos;applique</strong> à partir de la réception de votre demande. Ce mois est prélevé normalement et vous gardez l&apos;accès à la salle.</li>
                <li><strong>Des exceptions existent :</strong> mutation professionnelle, rupture du contrat de travail, déménagement lointain, maladie ou accident grave, sur justificatif.</li>
              </ul>
              <p>Le détail figure dans les <a href="/documents/contrat-inscription-infini-mouv.pdf" target="_blank" rel="noopener">conditions générales de vente</a>, articles 5 et 11.</p>
            </div>
            <FormulaireResiliation />
            <p className="resil__autre">
              Vous préférez un autre moyen ? Écrivez à <a href="mailto:agde@infini-mouv.fr">agde@infini-mouv.fr</a>,
              appelez le <a href="tel:+33986673838">09 86 67 38 38</a>{" "}ou passez à l&apos;accueil.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
