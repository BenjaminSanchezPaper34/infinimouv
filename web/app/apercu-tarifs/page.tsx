/* ------------------------------------------------------------------
   APERÇU POUR CYRIL (28/12/2026) : projet de nouveaux tarifs, NON VALIDÉ.
   Visible uniquement sur infinimouv.vercel.app/apercu-tarifs : 404 sur
   infini-mouv.fr, noindex, aucun lien, absente du sitemap.
   Une fois tranché : reporter dans /tarifs, puis supprimer ce dossier.
   ------------------------------------------------------------------ */
import type { Metadata } from "next";
import { FRAIS, eur } from "@/lib/grille";
import { reserverAuxApercus } from "./garde";
import { OFFRE_JANVIER } from "./offre-janvier";
import Motion from "@/components/Motion";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";
import PageHero from "@/components/PageHero";

export const metadata: Metadata = {
  title: "Aperçu : projet de nouveaux tarifs",
  description: "Page de travail, non publiée.",
  robots: { index: false, follow: false },
};

type Formule = {
  duree: string;
  engagement: string;
  prix: string | null; // null = tarif non communiqué publiquement
  mention: string;
  gel?: boolean; // gel de l'abonnement possible pendant 1 mois
  phare?: boolean;
};

const FORMULES: Formule[] = [
  {
    duree: "1 mois",
    engagement: "Sans engagement",
    prix: "42,90 €",
    mention: "La liberté totale, mois par mois. Idéal pour tester ou pour un séjour à Agde.",
  },
  {
    duree: "3 mois",
    engagement: "Engagement 3 mois",
    prix: "37,90 €",
    gel: true,
    mention: "Le bon compromis pour installer une vraie routine sans s'engager sur l'année.",
  },
  {
    duree: "12 mois",
    engagement: "Engagement 12 mois",
    prix: "32,90 €",
    gel: true,
    mention: "Notre meilleur tarif, pour celles et ceux qui s'inscrivent dans la durée.",
    phare: true,
  },
];

/* Calculs en centimes pour des arrondis justes. */
const centimes = (prix: string) => Math.round(parseFloat(prix.replace(",", ".")) * 100);
const euros = (c: number) => (Math.round(c) / 100).toFixed(2).replace(".", ",");
/** Équivalent à la semaine d'un prix mensuel : 12 mois répartis sur 52 semaines. */
const prixSemaine = (prix: string) => euros((centimes(prix) * 12) / 52);

const PRIX_12 = "32,90";
const C12 = centimes(PRIX_12);

const BASE_INCLUS = [
  "Accès libre 7j/7, de 6h à 23h",
  "Musculation guidée et poids libres (Matrix)",
  "Cardio : tapis, vélos, elliptiques, rameurs, escalator",
  "Cross-training en accès libre (espace extérieur couvert)",
  "Cours vidéos Les Mills®",
  "Bike interactif Les Mills®",
  "Vestiaires et douches",
  "1 option Confort au choix",
];

const OPTIONS = [
  {
    /* Une option Confort est intégrée d'office au prix, l'adhérent choisit laquelle (Benjamin, 28/12/2026) */
    nom: "Option Confort",
    prix: "Offerte",
    unite: "la 1re, puis +5 € l'option",
    items: [
      "Boisson hydratante Yanga® en accès illimité",
      "Suivi coaching mensuel",
      "Cours collectifs encadrés par un coach",
      "1 ami invité, 1 fois par semaine (uniquement pendant les horaires d'accueil)",
    ],
  },
  {
    nom: "Option Premium",
    prix: "+15 €",
    unite: "par option / mois",
    items: ["Suivi coaching expert", "Suivi nutritionnel personnalisé"],
    fonce: true,
  },
];

/* « Un mois, c'est un mois » : le même prix affiché, prélevé chaque mois ou toutes les 4 semaines. */
const MOIS = ["Janv", "Févr", "Mars", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"];
/* Contenu du pack starter (icônes Lucide : clipboard-pen, qr-code simplifié, dumbbell, licence ISC). */
const PACK = [
  {
    titre: "Frais d'inscription",
    detail: "Une seule fois, à votre arrivée au club",
    icone: ["M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z", "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2", "m9 14 2 2 4-4"],
  },
  {
    titre: "QR code ou badge",
    detail: "Pour entrer librement, de 6h à 23h",
    icone: ["M3 3h5v5H3z", "M16 3h5v5h-5z", "M3 16h5v5H3z", "M21 16h-3a2 2 0 0 0-2 2v3", "M21 21v.01", "M12 7v3a2 2 0 0 1-2 2H7", "M3 12h.01", "M12 3h.01", "M12 16v.01", "M16 12h1", "M21 12v.01", "M12 21v-1"],
  },
  {
    titre: "Séance coaching start",
    detail: "À réserver à l'accueil",
    icone: ["M6.5 6.5v11", "M17.5 6.5v11", "M6.5 12h11", "M3.5 9v6", "M20.5 9v6"],
  },
];

const FAQ_TARIFS: [string, string][] = [
  ["Le prix est-il par mois ou toutes les 4 semaines ?", "Par mois. Nos tarifs (32,90 €, 37,90 € ou 42,90 €) sont de vrais prix mensuels : 12 prélèvements par an. Prélèvement à date fixe chaque mois : pas de mauvaise surprise avec un 2e prélèvement dans le mois. Un tarif affiché « toutes les 4 semaines » donne 13 prélèvements par an, soit un mois de plus à payer chaque année."],
  ["Combien coûte un abonnement à la salle de sport Infini Mouv ?", "Trois formules : 42,90 €/mois sans engagement (1 mois), 37,90 €/mois avec un engagement de 3 mois, et 32,90 €/mois avec un engagement de 12 mois. La première option Confort est offerte, les suivantes sont à 5 € par mois."],
  ["Quelle option Confort puis-je choisir ?", "La première est offerte avec votre abonnement, au choix : la boisson Yanga® en accès illimité, le suivi coaching mensuel, les cours collectifs encadrés par un coach, ou 1 ami invité 1 fois par semaine. Vous pouvez en ajouter d'autres, à 5 € par mois l'option."],
  ["Les cours collectifs sont-ils compris dans l'abonnement ?", "Les cours vidéos Les Mills® sont compris pour tous. Les cours encadrés par un coach (C.A.F., Zumba, Pilates, Body Pump, Body Sculpt, Yoga, Stretching, Cross Training) sont offerts si vous les choisissez comme première option Confort, ou à 5 € par mois en option supplémentaire."],
  ["Y a-t-il des frais d'adhésion ?", "Le pack starter est à 44,90 €, à régler une seule fois : frais d'inscription, QR code ou badge, et séance coaching start. Il est offert en entier pour toute inscription du 1er au 30 janvier."],
  ["Comment résilier mon abonnement ?", "En ligne, sur la page « Résilier mon abonnement » (lien en bas du site), par e-mail à agde@infini-mouv.fr ou par courrier. Le préavis est d'un mois, après la période d'engagement."],
  ["Puis-je geler mon abonnement ?", "Oui, pendant 1 mois, sur les formules 3 mois et 12 mois."],
  ["Puis-je venir avec un ami ?", "Oui, en choisissant l'ami invité comme option Confort : 1 ami, 1 fois par semaine, uniquement pendant les horaires d'accueil."],
];

export default async function ApercuTarifs() {
  /* Jamais servie sur le domaine du client */
  await reserverAuxApercus();

  return (
    <div className="site" id="top">
      <Motion />
      <NavFaithful />

      <main>
        <PageHero src="/images/tarifs-infinimouv.webp" position="50% 55%" />

        <section className="section section--soft">
          <div className="wrap">
            <h1 className="h-section">
              <span className="grad">Nos tarifs</span>
              <span className="sr-only"> de la salle de sport Infini Mouv à Agde</span>
            </h1>
            <p className="apercu-note">Aperçu pour validation : ces tarifs ne sont pas en ligne.</p>
            <p className="svc-intro">
              Un abonnement clair, sans mauvaise surprise. Choisissez la durée
              qui vous convient, ajoutez les options qui vous ressemblent, et
              profitez de la salle en accès libre 7j/7 de 6h à 23h.
            </p>
          </div>
        </section>

        {/* ---------- FORMULES ---------- */}
        <section className="section" id="nos-formules" aria-labelledby="formules-title">
          <div className="wrap">
            <h2 className="h-section" id="formules-title">
              <span className="grad">Nos formules</span>
            </h2>
            {/* Offre de janvier : pack starter entier offert */}
            <div className="offre-janvier">
              <p className="offre-janvier__titre">Frais d&apos;adhésion à 0&nbsp;€</p>
              <p className="offre-janvier__texte">
                Offre de janvier, {OFFRE_JANVIER.dates}&nbsp;: votre pack starter à{" "}
                {eur(FRAIS.packStarter)} est offert.
              </p>
            </div>
            <div className="formules">
              {FORMULES.map((f, i) => (
                <article
                  className={`formule${f.phare ? " formule--phare" : ""}`}
                  data-reveal
                  data-reveal-delay={`${i * 100}`}
                  key={f.duree}
                >
                  {f.phare && <span className="formule__badge">Meilleur tarif</span>}
                  <h3 className="formule__duree">{f.duree}</h3>
                  <p className="formule__engagement">{f.engagement}</p>
                  <div className="formule__prix">
                    {f.prix ? (
                      <>
                        <span className="formule__montant">{f.prix}</span>
                        <span className="formule__unite">/ mois</span>
                      </>
                    ) : (
                      <span className="formule__sur-demande">Tarif sur demande</span>
                    )}
                  </div>
                  {f.prix && (
                    <p className="formule__semaine">soit {prixSemaine(f.prix)}&nbsp;€ par semaine</p>
                  )}
                  <p className="formule__mention">{f.mention}</p>
                  <p className="formule__frais">
                    Frais d&apos;adhésion <s>{eur(FRAIS.packStarter)}</s> <strong>0&nbsp;€</strong>
                  </p>
                  <p className={`formule__gel${f.gel ? "" : " formule__gel--vide"}`} aria-hidden={!f.gel}>{f.gel ? "Gel de l'abonnement possible pendant 1 mois" : "\u00a0"}</p>
                  <a className={`btn ${f.phare ? "btn--solid" : "btn--ghost"} formule__cta`} href={`/apercu-tarifs/inscription?duree=${parseInt(f.duree)}m`}>Je m&apos;inscris</a>
                </article>
              ))}
            </div>

            {/* Compris dans toutes les formules : directement sous les cartes (demande du 28/12/2026) */}
            <div className="inclus">
              <h3 className="inclus__titre">Compris dans l&apos;abonnement</h3>
              <ul className="adv-list inclus-list inclus-list--colonnes">
                {BASE_INCLUS.map((item) => (
                  <li key={item}>
                    <span className="ck">✓</span>
                    <div><h4>{item}</h4></div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Argument « vrai mois » (demande de Benjamin et Cyril, 02/12/2026) :
                comparaison générique, aucun concurrent nommé, chiffres vérifiables.
                Prix à la semaine = total annuel / 52. */}
            <div className="vrai-mois" data-reveal>
              <h3 className="vrai-mois__titre">Un mois, c&apos;est un mois</h3>
              <p className="vrai-mois__texte">
                Une année compte 52 semaines. Un tarif toutes les 4 semaines, cela fait
                13 prélèvements par an, pas 12.
                <br />
                Chez Infini Mouv, le prix affiché est un vrai prix mensuel.
              </p>
              {/* Comparaison purement informative : ni cadre ni arrondi, pour ne pas ressembler à des boutons */}
              {/* Une seule frise pour les deux cas : au-dessus nos 12 mois, en dessous les 13 prélèvements */}
              <div className="compar">
                <div className="compar__cas compar__cas--nous">
                  <h4 className="compar__titre">Chaque mois, chez nous : 12 prélèvements</h4>
                  <p className="compar__calcul">
                    12 × {PRIX_12}&nbsp;€ = <strong>{euros(C12 * 12)}&nbsp;€ par an</strong>, soit {euros((C12 * 12) / 52)}&nbsp;€ par semaine
                  </p>
                  <p className="compar__note">Prélèvement à date fixe chaque mois : pas de mauvaise surprise avec un 2e prélèvement dans le mois.</p>
                </div>
                <div className="compar__mois" aria-hidden="true">
                  {MOIS.map((m) => <span key={m}>{m}</span>)}
                  <span className="en-plus">13e</span>
                </div>
                <div className="compar__cas compar__cas--quatre">
                  <h4 className="compar__titre">Toutes les 4 semaines : 13 prélèvements</h4>
                  <p className="compar__calcul">
                    13 × {PRIX_12}&nbsp;€ = <strong>{euros(C12 * 13)}&nbsp;€ par an</strong>, soit {euros((C12 * 13) / 52)}&nbsp;€ par semaine
                  </p>
                  <p className="compar__bilan">{PRIX_12}&nbsp;€ de plus à payer chaque année</p>
                  <p className="compar__note">La date se décale à chaque prélèvement et, un mois dans l&apos;année, vous êtes prélevé 2 fois.</p>
                </div>
              </div>
              <p className="vrai-mois__conclusion">
                À prix affiché égal, un tarif sur 4 semaines vous fait payer un mois de plus chaque année.
              </p>
            </div>
          </div>
        </section>

        {/* ---------- OPTIONS ---------- */}
        <section className="section" aria-labelledby="options-title">
          <div className="wrap">
            <h2 className="h-section" id="options-title">
              <span className="grad">Les options</span>
            </h2>
            <p className="svc-intro">
              La première option Confort est offerte avec votre abonnement : vous choisissez
              laquelle. Chaque option Confort en plus est à 5&nbsp;€ par mois. Les options Premium s'ajoutent si vous le souhaitez.
            </p>
            <div className="options-grid">
              {OPTIONS.map((o, i) => (
                <article
                  className={`option-card${o.fonce ? " option-card--fonce" : ""}`}
                  data-reveal
                  data-reveal-delay={`${i * 100}`}
                  key={o.nom}
                >
                  <h3 className="option-card__nom">{o.nom}</h3>
                  <div className="option-card__prix">
                    <span className="option-card__montant">{o.prix}</span>
                    <span className="option-card__unite">{o.unite}</span>
                  </div>
                  <ul className="option-card__items">
                    {o.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- PACK STARTER ---------- (remplace les conditions, renvoyées aux CGV) */}
        <section className="section section--soft" aria-labelledby="pack-title">
          <div className="wrap">
            <h2 className="h-section" id="pack-title" style={{ textAlign: "center" }}>
              <span className="grad">Le pack starter</span>
            </h2>
            <div className="pack" data-reveal>
              <div className="pack__tete">
                <p className="pack__prix">
                  <s>{eur(FRAIS.packStarter)}</s>
                  <span className="pack__montant">0&nbsp;€</span>
                </p>
                <p className="pack__dates">Offert {OFFRE_JANVIER.dates}</p>
              </div>
              <ul className="pack__liste">
                {PACK.map((x) => (
                  <li key={x.titre}>
                    <span className="pack__icone" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        {x.icone.map((d) => <path d={d} key={d} />)}
                      </svg>
                    </span>
                    <h3 className="pack__titre">{x.titre}</h3>
                    <p className="pack__detail">{x.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
            <p className="conditions__note" style={{ textAlign: "center", marginInline: "auto" }}>
              Durée, résiliation et paiement&nbsp;: voir les{" "}
              <a href="/documents/contrat-inscription-infini-mouv.pdf" target="_blank" rel="noopener">conditions générales de vente</a>.
            </p>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="section" aria-labelledby="faq-tarifs-title">
          <div className="wrap">
            <h2 className="h-section" id="faq-tarifs-title" style={{ textAlign: "center" }}>
              <span className="grad">Questions sur les tarifs</span>
            </h2>
            <div className="faq">
              {FAQ_TARIFS.map(([q, a]) => (
                <details data-reveal key={q}>
                  <summary>{q}</summary>
                  <div className="faq__a">{a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- CTA ---------- */}
        <section className="section section--soft">
          <div className="wrap tarifs-cta">
            <h2 className="tarifs-cta__titre">Prêt à commencer&nbsp;?</h2>
            <p className="tarifs-cta__texte">
              Passez au club pour une visite, ou laissez-nous vos coordonnées&nbsp;:
              on vous rappelle et on choisit ensemble la formule qui vous
              correspond.
            </p>
            <div className="tarifs-cta__actions">
              <a className="btn btn--solid" href="/apercu-tarifs/inscription">Je m&apos;inscris</a>
              <a className="btn btn--ghost" href="tel:+33986673838">09 86 67 38 38</a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
