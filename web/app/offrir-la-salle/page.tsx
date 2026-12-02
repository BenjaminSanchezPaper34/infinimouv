import type { Metadata } from "next";
import Motion from "@/components/Motion";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Bon cadeau salle de sport à Agde : offrez 1, 3, 6 ou 12 mois",
  description:
    "Un cadeau santé pour Noël : bons cadeaux Infini Mouv à Agde, 1, 3, 6 ou 12 mois d'accès à la salle dès 27,90 € par mois, frais d'inscription compris. En vente à l'accueil.",
  alternates: { canonical: "/offrir-la-salle" },
};

/* ------------------------------------------------------------------
   Bons cadeaux : prix normal, sans remise (décision de Cyril, 01/12/2026).
   Prix = frais d'entrée + mois au tarif de la durée :
   1 mois = frais réduits 24,90 € (inscription + badge ou QR code) + 39,90 € ;
   dès 3 mois = Pack Starter 44,90 € + mois (34,90 € pour 3 et 6 mois, 27,90 € pour 12 mois).
   Vente à l'accueil ou en ligne (liens de paiement Stripe du compte Infini Mouv, créés le 01/12/2026).
   ------------------------------------------------------------------ */
type Bon = { duree: string; mensuel: string; ajout: string; total: string; lien: string; phare?: boolean };

/* Présentation alignée sur le mailing de Noël (01/12/2026) : tarif mensuel en grand, frais d'entrée
   dessous, total du bon en petit ; le 3 mois est mis en avant (« La plus populaire »). */
const BONS: Bon[] = [
  { duree: "1 mois", mensuel: "39,90 €", ajout: "+ inscription et badge ou QR code 24,90 €", total: "64,80 €", lien: "https://buy.stripe.com/28E00i20j3Pc4md1tedEs00" },
  { duree: "3 mois", mensuel: "34,90 €", ajout: "+ Pack Starter 44,90 €", total: "149,60 €", lien: "https://buy.stripe.com/eVqdR834n71og4Vgo8dEs01", phare: true },
  { duree: "6 mois", mensuel: "34,90 €", ajout: "+ Pack Starter 44,90 €", total: "254,30 €", lien: "https://buy.stripe.com/9B66oG0WfclI1a16NydEs02" },
  { duree: "12 mois", mensuel: "27,90 €", ajout: "+ Pack Starter 44,90 €", total: "379,70 €", lien: "https://buy.stripe.com/bJebJ0awPdpM2e50padEs03" },
];

const ETAPES: [string, string][] = [
  ["Achetez le bon", "En ligne par carte bancaire, ou sur place à l'accueil. En ligne, vous recevez votre reçu par e-mail."],
  ["Récupérez la carte à l'accueil", "Sur présentation du reçu, une carte cadeau au nom de la personne, avec le nombre de mois offerts, glissée dans une enveloppe : prête pour le pied du sapin."],
  ["Elle vient quand elle veut", "La personne se présente à l'accueil avec sa carte pour ouvrir son accès, puis profite de la salle 7j/7 de 6h à 23h."],
];

const HORAIRES_ACCUEIL: [string, string][] = [
  ["Du lundi au vendredi", "9h30 à 12h et 14h30 à 20h"],
  ["Le samedi", "9h30 à 12h"],
];

export default function OffrirLaSalle() {
  return (
    <div className="site" id="top">
      <Motion />
      <NavFaithful />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Accueil", item: "https://infini-mouv.fr/" },
              { "@type": "ListItem", position: 2, name: "Offrir la salle", item: "https://infini-mouv.fr/offrir-la-salle" },
            ],
          }),
        }}
      />

      <main>
        <section className="section section--soft tarifs-hero">
          <div className="wrap">
            <h1 className="h-section">
              <span className="grad">Offrez la salle</span>
              <span className="sr-only"> : bons cadeaux Infini Mouv à Agde</span>
            </h1>
            <p className="svc-intro">
              Pour Noël, offrez de la santé : des mois d&apos;accès à Infini Mouv, votre salle
              de sport à Agde, pour bouger, se renforcer et se sentir mieux toute l&apos;année.
              Frais d&apos;inscription compris, la personne n&apos;a plus qu&apos;à pousser la porte.
            </p>
          </div>
        </section>

        <section className="section" aria-labelledby="bons-title">
          <div className="wrap">
            <h2 className="h-section" id="bons-title">
              <span className="grad">Les bons cadeaux</span>
            </h2>
            <div className="formules formules--4">
              {BONS.map((b, i) => (
                <article
                  className={`formule${b.phare ? " formule--phare" : ""}`}
                  data-reveal
                  data-reveal-delay={`${i * 100}`}
                  key={b.duree}
                >
                  {b.phare && <span className="formule__badge">La plus populaire</span>}
                  <h3 className="formule__duree">{b.duree}</h3>
                  <p className="formule__engagement">d&apos;accès à la salle</p>
                  <div className="formule__prix">
                    <span className="formule__montant">{b.mensuel}</span>
                    <span className="formule__unite">/ mois</span>
                  </div>
                  <p className="formule__ajout">{b.ajout}</p>
                  <p className="formule__total">Soit {b.total} le bon cadeau</p>
                  <a className={`btn ${b.phare ? "btn--solid" : "btn--ghost"} formule__cta`} href={b.lien} rel="noopener">
                    Offrir en ligne
                  </a>
                </article>
              ))}
            </div>
            <p className="bons__note">
              Le <strong>Pack Starter</strong> (44,90 €) comprend l&apos;inscription, le badge ou QR code et une
              séance de coaching de départ. Le bon d&apos;un mois inclut l&apos;inscription et le badge ou QR
              code (24,90 €), sans la séance de coaching. En ligne par carte bancaire (paiement sécurisé) ou à
              l&apos;accueil du club. Accès libre 7j/7 de 6h à 23h pendant toute la durée offerte. Voir les{" "}
              <a href="/conditions-bons-cadeaux">conditions de vente des bons cadeaux</a>.
            </p>
          </div>
        </section>

        <section className="section section--soft" aria-labelledby="etapes-title">
          <div className="wrap">
            <h2 className="h-section" id="etapes-title">
              <span className="grad">Comment ça marche</span>
            </h2>
            <ol className="bons-etapes">
              {ETAPES.map(([titre, texte], i) => (
                <li className="bons-etape" data-reveal data-reveal-delay={`${i * 100}`} key={titre}>
                  <span className="bons-etape__num">{i + 1}</span>
                  <h3 className="bons-etape__titre">{titre}</h3>
                  <p className="bons-etape__texte">{texte}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" aria-labelledby="accueil-title">
          <div className="wrap bons-accueil">
            <div>
              <h2 className="h-section" id="accueil-title">
                <span className="grad">Horaires de l&apos;accueil</span>
              </h2>
              <dl className="bons-horaires">
                {HORAIRES_ACCUEIL.map(([jours, heures]) => (
                  <div key={jours}>
                    <dt>{jours}</dt>
                    <dd>{heures}</dd>
                  </div>
                ))}
              </dl>
              <p className="bons__note">
                Infini Mouv, 4 avenue du 11 Novembre 1918, 34300 Agde.
              </p>
            </div>
            <p className="cours-cta">
              <a className="btn btn--solid" href="tel:+33986673838">Appeler le club</a>
              <a
                className="btn btn--ghost"
                href="https://www.google.com/maps/search/?api=1&query=Infini+Mouv+4+avenue+du+11+Novembre+1918+34300+Agde"
                target="_blank"
                rel="noopener"
              >
                Itinéraire
              </a>
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
