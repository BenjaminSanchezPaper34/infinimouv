import type { Metadata } from "next";
import Motion from "@/components/Motion";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";
import PageHero from "@/components/PageHero";

const DESC =
  "Bon cadeau salle de sport à Agde : offrez 1, 3, 6 ou 12 mois d'accès à Infini Mouv, dès 27,90 € par mois, inscription comprise. Achat en ligne ou à l'accueil, carte cadeau à retirer au club.";

export const metadata: Metadata = {
  title: "Bon cadeau salle de sport à Agde : offrez 1, 3, 6 ou 12 mois",
  description: DESC,
  alternates: { canonical: "/offrir-la-salle" },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://infini-mouv.fr/offrir-la-salle",
    siteName: "Infini Mouv",
    title: "Offrez la salle : bons cadeaux Infini Mouv à Agde",
    description: DESC,
    images: [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: "Infini Mouv, salle de sport à Agde" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Offrez la salle : bons cadeaux Infini Mouv à Agde",
    description: DESC,
    images: ["/images/og-image.jpg"],
  },
};

/* ------------------------------------------------------------------
   Bons cadeaux : prix normal, sans remise (décision de Cyril, 01/12/2026).
   Prix = frais d'entrée + mois au tarif de la durée :
   1 mois = frais réduits 24,90 € (inscription + badge ou QR code) + 39,90 € ;
   dès 3 mois = Pack Starter 44,90 € (affiché « Pack Starter : inscription, badge personnel et séance de coaching de départ », 12/12/2026, aligné sur la relance) + mois (34,90 € pour 3 et 6 mois, 27,90 € pour 12 mois).
   Vente à l'accueil ou en ligne (liens de paiement Stripe du compte Infini Mouv, créés le 01/12/2026).
   ------------------------------------------------------------------ */
type Bon = { duree: string; mensuel: string; ajout: string; total: string; prix: number; lien: string; phare?: boolean };

/* Présentation alignée sur le mailing de Noël (01/12/2026) : tarif mensuel en grand, frais d'entrée
   dessous, total du bon en petit ; le 3 mois est mis en avant (« La plus populaire »). */
const BONS: Bon[] = [
  { duree: "1 mois", mensuel: "39,90 €", ajout: "+ 24,90 € d'inscription et badge personnel", total: "64,80 €", prix: 64.80, lien: "https://buy.stripe.com/28E00i20j3Pc4md1tedEs00" },
  { duree: "3 mois", mensuel: "34,90 €", ajout: "+ Pack Starter 44,90 € : inscription, badge personnel et séance de coaching de départ", total: "149,60 €", prix: 149.60, lien: "https://buy.stripe.com/eVqdR834n71og4Vgo8dEs01", phare: true },
  { duree: "6 mois", mensuel: "34,90 €", ajout: "+ Pack Starter 44,90 € : inscription, badge personnel et séance de coaching de départ", total: "254,30 €", prix: 254.30, lien: "https://buy.stripe.com/9B66oG0WfclI1a16NydEs02" },
  { duree: "12 mois", mensuel: "27,90 €", ajout: "+ Pack Starter 44,90 € : inscription, badge personnel et séance de coaching de départ", total: "379,70 €", prix: 379.70, lien: "https://buy.stripe.com/bJebJ0awPdpM2e50padEs03" },
];

const ETAPES: [string, string][] = [
  ["Achetez le bon", "En ligne par carte bancaire, ou sur place à l'accueil. En ligne, vous recevez votre reçu par e-mail."],
  ["Récupérez la carte à l'accueil", "Sur présentation du reçu, une carte cadeau au nom de la personne, avec le nombre de mois offerts, glissée dans une enveloppe : prête pour le pied du sapin."],
  ["Elle vient quand elle veut", "La personne se présente avec sa carte aux horaires d'ouverture de l'accueil (indiqués ci-dessous) pour ouvrir son accès, puis profite de la salle 7j/7 de 6h à 23h."],
];


/* FAQ visible (et reprise en JSON-LD) : réponses tirées des conditions de vente validées le 02/12/2026. */
const FAQ: [string, string][] = [
  ["Comment acheter un bon cadeau Infini Mouv ?", "En ligne sur cette page, par carte bancaire, Apple Pay, Google Pay ou en plusieurs fois, ou directement à l'accueil du club à Agde. En ligne, vous recevez un reçu par e-mail."],
  ["Comment récupérer la carte cadeau ?", "Présentez votre reçu à l'accueil, sur votre téléphone ou imprimé : on vous remet la carte cadeau au nom de la personne, dans son enveloppe."],
  ["Combien de temps le bon est-il valable ?", "Le bon doit être activé dans les 12 mois suivant l'achat. La durée offerte commence le jour où la personne active son accès à l'accueil."],
  ["Peut-on changer le nom de la personne qui reçoit le bon ?", "Non, le bon est nominatif : le nom indiqué à l'achat ne peut plus être modifié ensuite."],
  ["Que comprend le bon cadeau ?", "L'accès libre à la salle 7j/7 de 6h à 23h (musculation, cardio, cross-training, cours vidéos, vestiaires et douches), l'inscription et le badge personnel. Dès 3 mois, le Pack Starter ajoute une séance de coaching de départ."],
];

const HORAIRES_ACCUEIL: [string, string][] = [
  ["Du lundi au vendredi", "9h30 à 12h et 14h30 à 19h"],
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
            "@graph": [
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Accueil", item: "https://infini-mouv.fr/" },
                  { "@type": "ListItem", position: 2, name: "Bons cadeaux", item: "https://infini-mouv.fr/offrir-la-salle" },
                ],
              },
              {
                "@type": "ItemList",
                name: "Bons cadeaux Infini Mouv",
                itemListElement: BONS.map((b, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  item: {
                    "@type": "Product",
                    name: `Bon cadeau ${b.duree} Infini Mouv`,
                    description: `${b.duree} d'accès libre à la salle de sport Infini Mouv à Agde, 7j/7 de 6h à 23h, frais d'entrée compris. Carte cadeau nominative à retirer à l'accueil.`,
                    image: "https://infini-mouv.fr/images/og-image.jpg",
                    brand: { "@type": "Brand", name: "Infini Mouv" },
                    offers: {
                      "@type": "Offer",
                      price: b.prix.toFixed(2),
                      priceCurrency: "EUR",
                      availability: "https://schema.org/InStock",
                      url: "https://infini-mouv.fr/offrir-la-salle",
                      seller: { "@id": "https://infini-mouv.fr/#gym" },
                      // Carte remise à l'accueil : rien n'est expédié (rapport GSC « Fiches de marchand » du 03/12/2026).
                      shippingDetails: {
                        "@type": "OfferShippingDetails",
                        doesNotShip: true,
                        shippingDestination: { "@type": "DefinedRegion", addressCountry: "FR" },
                      },
                      // Reprend l'article 8 des conditions de vente : 14 jours de rétractation, remboursement total.
                      hasMerchantReturnPolicy: {
                        "@type": "MerchantReturnPolicy",
                        applicableCountry: "FR",
                        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
                        merchantReturnDays: 14,
                        returnMethod: "https://schema.org/ReturnByMail",
                        returnFees: "https://schema.org/FreeReturn",
                        merchantReturnLink: "https://infini-mouv.fr/conditions-bons-cadeaux",
                      },
                    },
                  },
                })),
              },
              {
                "@type": "FAQPage",
                mainEntity: FAQ.map(([q, r]) => ({
                  "@type": "Question",
                  name: q,
                  acceptedAnswer: { "@type": "Answer", text: r },
                })),
              },
            ],
          }),
        }}
      />

      <main>
        <PageHero src="/images/bons-cadeaux-infinimouv.webp" position="50% 50%" />

        <section className="section section--soft">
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
              Le badge personnel (badge ou QR code) et l&apos;inscription au club sont compris. Dès 3 mois, le Pack Starter
              ajoute une séance de coaching de départ pour bien démarrer. En ligne par carte bancaire (paiement sécurisé) ou à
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

        <section className="section section--soft" aria-labelledby="faq-title">
          <div className="wrap">
            <h2 className="h-section" id="faq-title">
              <span className="grad">Questions fréquentes</span>
            </h2>
            <div className="faq">
              {FAQ.map(([q, r]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p className="faq__a">{r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
