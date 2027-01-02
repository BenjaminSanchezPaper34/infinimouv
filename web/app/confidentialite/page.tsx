import type { Metadata } from "next";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Politique de confidentialité et gestion des cookies du site infini-mouv.fr : Infini Mouv, salle de sport à Agde.",
  alternates: { canonical: "/confidentialite" },
  // Hors de Google : ces pages prenaient la place des pages utiles sous le nom du club (GSC, décembre 2026).
  robots: { index: false, follow: true },
};

export default function Confidentialite() {
  return (
    <div className="site" id="top">
      <NavFaithful />
      <main>
        <section className="section legal">
          <div className="wrap legal__in">
            <h1 className="h-section"><span className="grad">Politique de confidentialité</span></h1>
            <p className="legal__chapo">
              Cette page explique quelles données personnelles sont collectées via
              le site infini-mouv.fr, pourquoi, combien de temps elles sont
              conservées et comment exercer vos droits.
            </p>

            <h2>1. Responsable du traitement</h2>
            <p>
              <strong>INFINI MOUV</strong>, 4T avenue du 11 Novembre 1918, 34300 Agde
              <br />
              Téléphone : <a href="tel:+33986673838">09 86 67 38 38</a> · Email :{" "}
              <a href="mailto:agde@infini-mouv.fr">agde@infini-mouv.fr</a>
            </p>

            <h2>2. Données collectées via le site</h2>
            <p>
              Le site est un site de présentation. Les seules données que vous nous
              transmettez volontairement le sont via le <strong>formulaire de contact</strong> :
              nom et prénom, téléphone, adresse email, objectifs sportifs, période
              d&apos;abonnement envisagée et contenu de votre message.
            </p>
            <p id="newsletter">
              Si vous vous inscrivez à notre <strong>lettre d&apos;information</strong> (bandeau en bas des pages), nous
              enregistrons votre adresse e-mail, votre prénom si vous l&apos;indiquez, ainsi que la page et la date de
              votre inscription. Ces données servent uniquement à vous envoyer les nouvelles du club (offres, cours,
              événements), sur la base de votre consentement. Chaque message contient un lien de désinscription ; vous
              pouvez aussi nous écrire. Elles sont conservées tant que vous restez inscrit, et supprimées au plus tard
              3 ans après votre dernière ouverture de nos messages.
            </p>
            <p id="inscription-en-ligne">
              La page <strong>Inscription en ligne</strong> calcule votre formule sans enregistrer aucune donnée
              personnelle. Pour vous inscrire, vous êtes ensuite dirigé vers l&apos;espace membre sécurisé du club,
              géré par notre logiciel Xplor Deciplus : c&apos;est là que vous créez votre compte et réglez votre
              abonnement par carte bancaire. Ces données sont traitées pour l&apos;exécution de votre contrat.
            </p>
            <p id="resiliation">
              Si vous utilisez la page <strong>Résilier mon abonnement</strong>, nous recevons vos nom, prénom,
              date de naissance, e-mail, téléphone, la date d&apos;effet souhaitée et, si vous l&apos;indiquez, le
              motif. Ces données servent uniquement à traiter votre résiliation et à vous en envoyer un accusé de
              réception, sur la base de nos obligations légales. Elles sont conservées le temps de la relation
              contractuelle puis selon les délais de prescription applicables.
            </p>

            <h2>3. Finalités et base légale</h2>
            <p>
              Ces données servent uniquement à <strong>répondre à votre demande</strong> et,
              le cas échéant, à vous accompagner dans votre inscription. La base
              légale est votre consentement, ainsi que les mesures précontractuelles
              prises à votre demande. Elles ne sont ni vendues ni cédées à des tiers
              à des fins commerciales.
            </p>

            <h2>4. Destinataires</h2>
            <p>
              Vos données sont traitées par l&apos;équipe du club. Elles peuvent être
              hébergées ou traitées par nos prestataires techniques :
            </p>
            <ul className="legal__liste">
              <li><strong>Vercel</strong> : hébergement du site</li>
              <li><strong>Elfsight</strong> : widgets de formulaire, avis et Instagram</li>
              <li><strong>Xplor Deciplus</strong> : logiciel de gestion des adhérents du club</li>
              <li>un prestataire d&apos;envoi d&apos;e-mails, pour la lettre d&apos;information et les accusés de réception de résiliation</li>
            </ul>

            <h2>5. Durée de conservation</h2>
            <p>
              Les demandes de contact sont conservées le temps nécessaire à leur
              traitement, puis au maximum <strong>3 ans</strong> à compter du dernier
              contact. Les données des adhérents sont conservées pendant la durée
              du contrat, puis selon les obligations légales et comptables
              applicables.
            </p>

            <h2>6. Vos droits</h2>
            <p>
              Conformément au RGPD, vous disposez d&apos;un droit d&apos;accès, de
              rectification, d&apos;effacement, de limitation, d&apos;opposition et de
              portabilité de vos données, ainsi que du droit de retirer votre
              consentement à tout moment. Pour les exercer, écrivez à{" "}
              <a href="mailto:agde@infini-mouv.fr">agde@infini-mouv.fr</a> ou à
              l&apos;adresse du club.
            </p>
            <p>
              Vous pouvez également introduire une réclamation auprès de la CNIL :{" "}
              <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">www.cnil.fr</a>.
            </p>

            <h2>7. Cookies et services tiers</h2>
            <p>
              Le site ne dépose <strong>aucun cookie publicitaire ni de mesure
              d&apos;audience</strong>. La fréquentation est mesurée par Vercel Web
              Analytics, <strong>sans cookie</strong> et sans identifier les visiteurs :
              pages vues, provenance, type d&apos;appareil, et quelques actions comme
              l&apos;envoi d&apos;une inscription en ligne. Ces statistiques anonymes,
              exemptées de consentement, ne servent qu&apos;à améliorer le site.
              En revanche, certains contenus proviennent de services externes
              susceptibles de déposer des cookies :
            </p>
            <ul className="legal__liste">
              <li><strong>Elfsight</strong> : formulaire de contact, avis Google, flux Instagram</li>
              <li><strong>Google Maps</strong> : carte de localisation du club</li>
            </ul>
            <p>
              Ces services d&apos;affichage sont <strong>actifs par défaut</strong> afin
              que le site fonctionne sans étape préalable. Vous pouvez les
              <strong> désactiver à tout moment</strong>, service par service, depuis
              le lien « Préférences de confidentialité » en pied de page (ou{" "}
              <a href="/#preferences">directement ici</a>). Votre refus est mémorisé
              dans votre navigateur et respecté à chaque visite ; l&apos;information
              utile (par exemple notre adresse à la place de la carte) reste
              affichée, avec un bouton pour réactiver le service si vous changez
              d&apos;avis.
            </p>

            <h2>8. Vidéosurveillance du club</h2>
            <p>
              Les locaux du club sont placés sous vidéosurveillance. Les images sont
              conservées 30 jours et ne sont consultées qu&apos;en cas d&apos;incident,
              par la direction et l&apos;agent d&apos;accueil. Une notice d&apos;information
              complète est disponible à l&apos;accueil.
            </p>

            <h2>9. Mise à jour</h2>
            <p>
              Cette politique peut évoluer, notamment en cas d&apos;évolution
              législative ou de changement de prestataire. Dernière mise à jour :
              décembre 2026.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
