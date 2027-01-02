import SoireeAnniversaire from "@/components/SoireeAnniversaire";
import Image from "next/image";
import { ElfsightPlatform, ElfsightWidget, CarteGoogle } from "@/components/TiersConsentis";
import { ITINERAIRE } from "@/lib/club";
import Motion from "@/components/Motion";
import HeroVideo from "@/components/HeroVideo";
import HeroTitre from "@/components/HeroTitre";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";

/* Activités : titres seuls, alignés à gauche, une par ligne (sans picto) */
const ACTS = [
  "Musculation",
  "Cardio",
  "Bike",
  "Coaching",
  "Cours collectifs",
  "Cross training",
  "Plan alimentaire",
];

const FEATS = [
  {
    icon: "time-infinimouv.svg",
    title: "Accès libre 7j/7, de 6h à 23h",
    text: "Entraînez-vous à votre rythme, en accès libre toute la semaine. Matin, pause déjeuner ou soirée : il y a toujours un créneau, dans un espace complet, propre et parfaitement équipé.",
  },
  {
    icon: "air-infinimouv.svg",
    title: "Un air purifié et renouvelé",
    text: "Un système professionnel renouvelle et purifie l'air en continu. Le club reste filtré et oxygéné, pour un environnement plus sain, plus agréable et idéal pour la pratique sportive.",
  },
  {
    icon: "objectif-infinimouv.svg",
    title: "Coaching personnalisé",
    text: "Nos coachs diplômés assurent un suivi sur mesure : 1 à 2 entretiens par mois pour bâtir votre programme et suivre vos progrès : perte de poids, prise de masse ou retour au sport.",
  },
];

const ADV = [
  ["Environnement sain", "Salle pensée pour votre santé : propre et lumineuse."],
  ["Air pur & dynamisant", "Ventilation optimisée pour s'entraîner dans des conditions idéales."],
  ["Accompagnement", "Une équipe de coachs présents pour vous guider vers vos objectifs."],
  ["Résultats optimisés", "Programmes sur mesure et suivi régulier de vos progrès."],
  ["Santé préservée", "Une approche bien-être globale, au-delà de la performance."],
  ["Énergie régulée", "Retrouvez votre vitalité et vos instincts naturels."],
];

const FAQ = [
  ["Quels sont les horaires d'ouverture d'Infini Mouv ?", "La salle est en accès libre 7j/7, de 6h00 à 23h00."],
  ["Où se trouve la salle de sport Infini Mouv à Agde ?", "Au 4 avenue du 11 Novembre 1918, 34300 Agde (parking du cinéma), à quelques minutes du Cap d'Agde, du Grau d'Agde, de Vias et de Marseillan."],
  ["Y a-t-il une salle de sport près du Cap d'Agde ?", "Oui. Infini Mouv se trouve à Agde, à environ 10 minutes en voiture du Cap d'Agde, du Grau d'Agde, de Vias et de Marseillan. Vous vous garez sur le parking du cinéma, juste à côté, et la salle est en accès libre 7j/7 de 6h à 23h."],
  ["Y a-t-il des cours de Pilates à Agde ?", "Oui, deux séances de Pilates par semaine le jeudi (12h15 et 19h15), encadrées par un coach, ainsi que du Yoga le mercredi et du Stretching. Voir le planning des cours."],
  ["Combien coûte un abonnement chez Infini Mouv ?", "Trois formules : 27,90€/mois avec engagement 12 mois, 34,90€/mois avec engagement 3 mois, et 39,90€/mois sans engagement. Options Confort (+5€) et Premium (+15€) disponibles."],
  ["Quels cours collectifs sont proposés ?", "Cours Les Mills (BodyPump, BodyCombat, RPM…), CAF, Yoga, Pilates, Stretching, Zumba, Cross Training et bike interactif Les Mills."],
  ["Y a-t-il du coaching personnalisé ?", "Oui, nos coachs diplômés proposent un suivi personnalisé avec 1 à 2 entretiens individuels par mois."],
  ["Comment réserver un cours collectif ?", "Via l'application Xplor Active (code centre « infinimouv ») ou directement à l'accueil du club."],
  ["Y a-t-il un parking ?", "Oui, le parking du cinéma se trouve juste à côté de la salle."],
  ["Quels équipements de musculation propose la salle ?", "Un plateau complet de machines Matrix, poids libres et zone cardio, dans un espace climatisé et purifié."],
  ["Le club propose-t-il du Cross Training ?", "Oui, un espace et des cours dédiés au cross-training sont disponibles."],
];

export const metadata = {
  alternates: { canonical: "/" },
};

/* Régénérée toutes les heures : les sections datées (soirée des 10 ans)
   apparaissent et disparaissent seules, sans redéploiement. */
export const revalidate = 3600;

export default function Home() {
  return (
    <div className="site" id="top">
      <Motion />
      <NavFaithful />

      {/* Plateforme Elfsight — chargée uniquement après consentement (RGPD) */}
      <ElfsightPlatform />

      {/* Schema FAQ — généré depuis la FAQ affichée plus bas (toujours synchrone) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map(([q, a]) => ({
              "@type": "Question",
              name: q,
              acceptedAnswer: { "@type": "Answer", text: a },
            })),
          }),
        }}
      />


      <main>
        {/* ============ HERO ============ */}
        <section className="hero">
          <HeroVideo />
          <div className="wrap hero__in">
            <HeroTitre />
            <div className="hero__price">
              <span className="lead">Votre abonnement à partir de</span>
              <span className="amount">
                27,90€<sup>*</sup>
              </span>
            </div>
          </div>
          <a className="hero__scroll" href="#activites" aria-label="Découvrir">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </a>
        </section>

        {/* ============ SOIRÉE DES 10 ANS (temporaire, s'éteint seule le 17/10) ============ */}
        <SoireeAnniversaire />

        {/* ============ ACTIVITÉS ============ */}
        <section className="acts" id="activites" aria-label="Nos activités">
          <div className="wrap">
            <ul className="acts__list">
              {ACTS.map((label, i) => (
                /* Apparition en cascade : chaque ligne suit la précédente de 90 ms */
                <li className="act" data-reveal data-reveal-delay={`${i * 90}`} key={label}>
                  <span className="act__label">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============ NOTRE OFFRE ============ */}
        <section className="section section--soft" id="tarifs" aria-labelledby="t-offre">
          <div className="wrap">
            <h2 className="h-section" id="t-offre">
              <span className="grad">Notre offre</span>
            </h2>
            <div className="pricing__grid">
              <div className="card plan" data-reveal>
                <div className="plan__name">L&apos;abonnement</div>
                <p className="plan__intro">Inclus dans l&apos;offre :</p>
                <ul>
                  <li>Musculation</li>
                  <li>Cross-training</li>
                  <li>Cardio-training</li>
                  <li>Cours virtuels Les Mills®</li>
                  <li>Bike interactif Les Mills®</li>
                  <li>Accès aux douches</li>
                </ul>
                <div className="plan__price">
                  <span className="lead">À partir de</span>
                  <div className="amount">
                    27,90€<sup>*</sup>
                  </div>
                </div>
              </div>

              <div className="card" data-reveal data-reveal-delay="100">
                <div className="opts__title">Les options</div>
                <div className="opts__grid">
                  <div className="opt">
                    <h4>Options Conforts :</h4>
                    <ul>
                      <li>Boisson hydratante Yanga®</li>
                      <li>Suivi coaching mensuel</li>
                      <li>Cours avec le coach</li>
                    </ul>
                    <div className="opt__plus">Supplément par option</div>
                    <div className="opt__price">
                      5,00€<sup>*</sup>
                    </div>
                  </div>
                  <div className="opt">
                    <h4>Options Premiums :</h4>
                    <ul>
                      <li>Suivi coaching expert</li>
                      <li>Suivi nutritionnel</li>
                    </ul>
                    <div className="opt__plus">Supplément par option</div>
                    <div className="opt__price">
                      15,00€<sup>*</sup>
                    </div>
                  </div>
                </div>
                <p className="pricing__note">
                  *Vrai prix mensuel (12 prélèvements par an, pas toutes les 4 semaines), pour un engagement de 12 mois sans option. Formules
                  3&nbsp;mois (34,90&nbsp;€) et sans engagement (39,90&nbsp;€)
                  également disponibles,{" "}
                  <a href="/tarifs">voir tous les tarifs et conditions</a>.
                </p>
              </div>
            </div>
            <div className="cta-band">
              <a className="btn btn--solid" href="/tarifs#nos-formules">
                Je m&apos;inscris
              </a>
            </div>
          </div>
        </section>

        {/* ============ AVANTAGES (3 cartes) + CTA ============ */}
        <section className="section" aria-label="Avantages">
          <div className="wrap">
            <div className="feats">
              {FEATS.map((f, i) => (
                <article className="feat" data-reveal data-reveal-delay={`${i * 100}`} key={f.title}>
                  <span className="feat__badge">
                    <img className="feat__icon" src={`/images/${f.icon}`} alt="" />
                  </span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </article>
              ))}
            </div>
            <div className="cta-band">
              <a className="btn btn--solid" href="/services-equipements">
                Voir tous les services
              </a>
            </div>
          </div>
        </section>

        {/* ============ AVIS Google — widget Elfsight (avis réels, à jour) ============ */}
        <section className="section section--soft" aria-label="Avis Google">
          <div className="wrap">
            {/* Ligne statique (HTML serveur) : lisible par Google/IA même sans JS */}
            <p className="reviews-proof">
              {/* Pas de nombre d'adhérents : refusé par Cyril le 27/11/2026 */}
              <strong>4,6/5</strong> sur Google : nos adhérents recommandent
              Infini Mouv, salle de sport à Agde.
            </p>
            <div className="reviews-embed" data-reveal>
              <ElfsightWidget
                appId="3b256931-09f1-4343-b758-dc63e25ed835"
                titre="Avis Google"
                description="Nos avis Google sont affichés via un service externe qui dépose des cookies. Note actuelle : 4,6/5."
              />
            </div>
          </div>
        </section>

        {/* ============ NOS AVANTAGES (split) ============ */}
        <section className="section" id="nos-avantages" aria-labelledby="t-adv">
          <div className="wrap">
            <h2 className="h-section" id="t-adv">
              <span className="grad">Nos avantages</span>
            </h2>
            <div className="split">
              <div className="split__img" data-reveal>
                <Image
                  src="/images/avantages-infinimouv.webp"
                  alt="Plateau de musculation Matrix de la salle Infini Mouv à Agde"
                  width={1200}
                  height={900}
                  sizes="(min-width:901px) 50vw, 100vw"
                />
              </div>
              <ul className="adv-list" data-reveal data-reveal-delay="120">
                {ADV.map(([t, d]) => (
                  <li key={t}>
                    <span className="ck">✓</span>
                    <div>
                      <h4>{t}</h4>
                      <p>{d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section className="section section--soft" aria-labelledby="t-faq">
          <div className="wrap">
            <h2 className="h-section" id="t-faq" style={{ textAlign: "center" }}>
              <span className="grad">Questions fréquentes</span>
            </h2>
            <div className="faq">
              {FAQ.map(([q, a]) => (
                <details data-reveal key={q}>
                  <summary>{q}</summary>
                  <div className="faq__a">{a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ============ CONTACT ============ */}
        <section className="section" id="contact" aria-labelledby="t-contact">
          <div className="wrap">
            <div className="contact__grid">
              {/* Flux Instagram — widget Elfsight (@infinimouv_agde) */}
              <div className="insta-embed" data-reveal>
                <ElfsightWidget
                  appId="f78ecb2d-dd4e-45f8-b790-65080821565e"
                  titre="Flux Instagram"
                  description="Notre fil Instagram @infinimouv_agde est affiché via un service externe qui dépose des cookies."
                />
              </div>

              {/* Formulaire contact (natif) */}
              <div className="contact__right" data-reveal data-reveal-delay="120">
                <h2 className="h-section" id="t-contact">
                  <span className="grad">Contact</span>
                </h2>
                {/* Formulaire de contact — widget Elfsight (compte client) */}
                <ElfsightWidget
                  appId="45ac13a6-3fc2-4728-88e6-e203a8b1018a"
                  titre="Formulaire de contact"
                  description="Notre formulaire est fourni par un service externe qui dépose des cookies. Vous pouvez sinon nous appeler au 09 86 67 38 38."
                />
              </div>
            </div>

            {/* Carte Google — signal géographique local (chargée en différé) */}
            <div className="contact-map" data-reveal>
              <CarteGoogle />
            </div>
            <p className="contact__zone">
              Salle de sport à Agde, parking du cinéma, à quelques minutes du
              Cap d&apos;Agde, du Grau d&apos;Agde, de Vias et de Marseillan.{" "}
              <a className="contact__itineraire" href={ITINERAIRE} target="_blank" rel="noopener">Itinéraire</a>
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
