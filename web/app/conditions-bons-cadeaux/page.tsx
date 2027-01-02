import type { Metadata } from "next";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Conditions de vente des bons cadeaux",
  description: "Conditions générales de vente des bons cadeaux Infini Mouv, salle de sport à Agde : prix, remise, activation, validité, rétractation.",
  alternates: { canonical: "/conditions-bons-cadeaux" },
  // Hors de Google : ces pages prenaient la place des pages utiles sous le nom du club (GSC, décembre 2026).
  robots: { index: false, follow: true },
};

/* CGV des bons cadeaux, décisions de Cyril du 02/12/2026 (validité 12 mois, bon nominatif,
   médiateur MTV repris du contrat d'adhésion). Rétractation 14 jours conservée par prudence. */
export default function ConditionsBonsCadeaux() {
  return (
    <div className="site" id="top">
      <NavFaithful />
      <main>
        <section className="section legal">
          <div className="wrap legal__in">
            <h1 className="h-section"><span className="grad">Conditions de vente des bons cadeaux</span></h1>
            <p className="legal__chapo">En vigueur au 2 décembre 2026.</p>

            <h2>1. Vendeur</h2>
            <p>
              Les bons cadeaux sont vendus par <strong>BODYCONCEPT</strong>, SAS, nom commercial Infini Mouv,
              SIREN 821 761 277, TVA intracommunautaire FR34821761277, 4T avenue du 11 Novembre 1918, 34300 Agde.
              Téléphone : <a href="tel:+33986673838">09 86 67 38 38</a>. E-mail :{" "}
              <a href="mailto:agde@infini-mouv.fr">agde@infini-mouv.fr</a>.
            </p>

            <h2>2. Objet</h2>
            <p>
              Les présentes conditions s&apos;appliquent à l&apos;achat en ligne de bons cadeaux donnant accès à la salle
              de sport Infini Mouv à Agde. Elles complètent les conditions d&apos;abonnement et le règlement intérieur
              du club, que le bénéficiaire accepte lors de l&apos;activation de son bon.
            </p>

            <h2>3. Bons cadeaux et prix</h2>
            <p>
              1 mois : 64,80 € TTC (1 mois d&apos;accès, frais d&apos;inscription et QR code ou badge compris).
              <br />3 mois : 149,60 € TTC. 6 mois : 254,30 € TTC. 12 mois : 379,70 € TTC (accès pour la durée choisie,
              Pack Starter compris : frais d&apos;inscription, badge ou QR code, séance de coaching de départ).
            </p>
            <p>
              L&apos;accès comprend l&apos;offre de base du club : accès libre 7j/7 de 6h à 23h, musculation, cardio,
              cross-training en libre, cours vidéos, vestiaires et douches. Les options Confort et Premium ne sont pas
              incluses et peuvent être ajoutées à l&apos;accueil.
            </p>

            <h2>4. Commande et paiement</h2>
            <p>
              La commande se fait en ligne depuis la page <a href="/offrir-la-salle">Offrir la salle</a>. Le paiement
              par carte bancaire est sécurisé et débité à la commande. L&apos;acheteur indique le nom de la personne qui
              recevra le bon. Un reçu de paiement lui est envoyé par e-mail.
            </p>

            <h2>5. Remise du bon</h2>
            <p>
              Sur présentation du reçu à l&apos;accueil du club, l&apos;acheteur reçoit la carte cadeau au nom du
              bénéficiaire, dans son enveloppe. Horaires de l&apos;accueil : du lundi au vendredi de 9h30 à 12h et de
              14h30 à 20h, le samedi de 9h30 à 12h.
            </p>

            <h2>6. Bénéficiaire et activation</h2>
            <p>
              Le bon est nominatif : le nom du bénéficiaire ne peut pas être modifié après l&apos;achat. Le bénéficiaire
              active son bon à l&apos;accueil, complète sa fiche d&apos;inscription et accepte le règlement intérieur. La
              durée d&apos;accès commence le jour de l&apos;activation.
            </p>

            <h2>7. Durée de validité</h2>
            <p>
              Le bon doit être activé dans un délai de 12 mois à compter de la date d&apos;achat. Passé ce délai, il ne
              peut plus être activé ni remboursé.
            </p>

            <h2>8. Droit de rétractation</h2>
            <p>
              Conformément à l&apos;article L221-18 du Code de la consommation, l&apos;acheteur dispose de 14 jours à
              compter de l&apos;achat pour se rétracter, sans avoir à se justifier, par e-mail à agde@infini-mouv.fr ou
              par courrier au club, tant que le bon n&apos;a pas été activé. Le club rembourse alors la totalité du prix,
              par le même moyen de paiement, dans les 14 jours suivant la demande.
            </p>

            <h2>9. Remboursement et perte</h2>
            <p>
              Hors exercice du droit de rétractation, le bon n&apos;est ni remboursable ni échangeable contre de
              l&apos;argent. En cas de perte de la carte cadeau avant activation, le club la réédite sur présentation du
              reçu de paiement.
            </p>

            <h2>10. Données personnelles</h2>
            <p>
              Les données collectées lors de la commande (nom, e-mail, nom du bénéficiaire) servent uniquement à
              traiter la commande et à remettre le bon. Le détail figure dans la{" "}
              <a href="/confidentialite">politique de confidentialité</a>.
            </p>

            <h2>11. Médiation et litiges</h2>
            <p>
              En cas de litige, le client peut recourir gratuitement au médiateur de la consommation dont relève le
              club : Monsieur Jean-Pierre Mas, Médiateur Tourisme Voyage (MTV), via le formulaire disponible sur{" "}
              <a href="https://www.mtv.travel/demande-saisine/" target="_blank" rel="noopener">mtv.travel</a> ou par
              courrier à MTV Médiation Tourisme Voyage, BP 80 303, 75823 Paris Cedex 17. Le recours au médiateur
              suppose une réclamation écrite préalable adressée au club, restée sans réponse satisfaisante pendant un
              mois. Les présentes conditions sont soumises au droit français.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
