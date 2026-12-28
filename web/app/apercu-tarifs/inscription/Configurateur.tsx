"use client";

import { useState } from "react";
import { ACCES, ACCUEIL, FRAIS, HORAIRES, eur } from "@/lib/grille";
import { PACK_EN_LIGNE } from "@/lib/boutique-deciplus";

/* Grille du projet (centimes). À reporter dans lib/grille.ts une fois validée. */
const DUREES = [
  { id: "1m", label: "1 mois", mensuel: 4290, engagement: "Sans engagement", gel: false },
  { id: "3m", label: "3 mois", mensuel: 3790, engagement: "Engagement 3 mois", gel: true },
  { id: "12m", label: "12 mois", mensuel: 3290, engagement: "Engagement 12 mois", gel: true },
];

/* Une option Confort est intégrée d'office au prix : l'adhérent choisit laquelle. */
const CONFORT = [
  { id: "yanga", nom: "Boisson hydratante Yanga® en accès illimité", note: "" },
  { id: "coaching", nom: "Suivi coaching mensuel", note: "" },
  { id: "cours", nom: "Cours collectifs encadrés par un coach", note: "" },
  { id: "ami", nom: "1 ami invité, 1 fois par semaine", note: "Uniquement pendant les horaires d'accueil" },
];

const PREMIUM = [
  { id: "expert", nom: "Suivi coaching expert", mensuel: 1500 },
  { id: "nutrition", nom: "Suivi nutritionnel personnalisé", mensuel: 1500 },
];

export default function Configurateur({ dureeInitiale }: { dureeInitiale?: string }) {
  const [dureeId, setDureeId] = useState(DUREES.some((x) => x.id === dureeInitiale) ? dureeInitiale! : "12m");
  const [confortId, setConfortId] = useState<string | null>(null);
  const [cochees, setCochees] = useState<string[]>([]);

  const duree = DUREES.find((x) => x.id === dureeId)!;
  const choisies = PREMIUM.filter((o) => cochees.includes(o.id));
  const mensualite = duree.mensuel + choisies.reduce((t, o) => t + o.mensuel, 0);
  const confort = CONFORT.find((c) => c.id === confortId);
  /* Même règle que sur le site : un seul suivi coaching à la fois, mensuel OU expert. */
  const choisirConfort = (id: string) => {
    setConfortId(id);
    if (id === "coaching") setCochees((p) => p.filter((x) => x !== "expert"));
  };
  const basculer = (id: string) => {
    if (id === "expert" && confortId === "coaching" && !cochees.includes(id)) setConfortId(null);
    setCochees((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  return (
    <div className="sim sim--inscription">
      <div className="sim__choix">
        <fieldset className="sim__bloc">
          <legend className="sim__legende">1. Votre durée</legend>
          <div className="sim__durees" role="radiogroup" aria-label="Durée d'abonnement">
            {DUREES.map((x) => (
              <label key={x.id} className={`sim-duree${x.id === dureeId ? " est-choisi" : ""}`}>
                <input type="radio" name="duree" checked={x.id === dureeId} onChange={() => setDureeId(x.id)} />
                <span className="sim-duree__label">{x.label}</span>
                <span className="sim-duree__prix">{eur(x.mensuel)}<small>/mois</small></span>
                <span className="sim-duree__engagement">{x.engagement}</span>
              </label>
            ))}
          </div>
          <p className="sim__apropos">Gel de l&apos;abonnement possible pendant 1 mois sur les formules 3 mois et 12 mois.</p>
        </fieldset>

        <fieldset className="sim__bloc">
          <legend className="sim__legende">2. Votre option Confort <span className="sim__facultatif">(comprise dans le prix, choisissez-en une)</span></legend>
          <div className="sim__options" role="radiogroup" aria-label="Option Confort comprise">
            {CONFORT.map((o) => (
              <label key={o.id} className={`sim-option${o.id === confortId ? " est-choisi" : ""}`}>
                <input type="radio" name="confort" checked={o.id === confortId} onChange={() => choisirConfort(o.id)} />
                <span className="sim-option__coche" aria-hidden="true">✓</span>
                <span className="sim-option__corps">
                  <span className="sim-option__nom">{o.nom}</span>
                  {o.note && <span className="sim-option__resume" style={{ fontSize: 14 }}>{o.note}</span>}
                </span>
                <span className="sim-option__prix">Compris</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="sim__bloc">
          <legend className="sim__legende">3. Vos options Premium <span className="sim__facultatif">(facultatif)</span></legend>
          <div className="sim__options">
            {PREMIUM.map((o) => (
              <label key={o.id} className={`sim-option${cochees.includes(o.id) ? " est-choisi" : ""}`}>
                <input type="checkbox" checked={cochees.includes(o.id)} onChange={() => basculer(o.id)} />
                <span className="sim-option__coche" aria-hidden="true">✓</span>
                <span className="sim-option__corps"><span className="sim-option__nom">{o.nom}</span></span>
                <span className="sim-option__prix">+{eur(o.mensuel)}<small>/mois</small></span>
              </label>
            ))}
          </div>
          <p className="sim__apropos">Suivi coaching : mensuel ou expert, une seule formule à la fois.</p>
        </fieldset>

          <fieldset className="sim__bloc">
            <legend className="sim__legende">4. Votre accès au club</legend>
            <div className="sim__encadre">
              <p>
                <strong>Votre QR code, sur votre téléphone.</strong>{" "}
                Il est compris dans le pack starter et vous ouvre la salle
                sans passer par l&apos;accueil. Vous préférez un badge ? Demandez-le à l&apos;accueil du club.
              </p>
            </div>
            <p className="sim__apropos">En cas de perte, détérioration ou vol : remplacement du QR code {eur(ACCES[0].remplacement)}.</p>
            <p className="sim__apropos">
              Accueil du club : {ACCUEIL.map((a) => `${a.jours.toLowerCase()} ${a.heures}`).join(", ")}.
              Accès libre de {HORAIRES.ouverture}h à {HORAIRES.fermeture}h, 7j/7.
            </p>
          </fieldset>

            <fieldset className="sim__bloc">
              <legend className="sim__legende">5. La suite, en 3 minutes</legend>
              <ol className="sim__etapes">
                <li>
                  <strong>Créez votre compte membre, en 1 minute.</strong>{" "}Le plus rapide : « S&apos;inscrire avec Google »,
                  sans mot de passe à retenir. Ce compte vous servira ensuite pour votre QR code d&apos;accès et vos réservations de cours.
                  Déjà adhérent ? Cliquez sur « Connexion ».
                </li>
                <li><strong>Vérifiez votre formule et payez par carte</strong> : la 1re mensualité aujourd&apos;hui, puis chaque mois automatiquement sur la même carte. Vous acceptez les conditions générales au moment de payer.</li>
                <li><strong>Venez vous entraîner</strong> : votre QR code est dans l&apos;appli Xplor Active. Photo et séance coaching start se règlent à l&apos;accueil.</li>
              </ol>
              <p className="sim__apropos">
                Engagement selon la durée choisie, résiliation après engagement avec un préavis d&apos;un mois, droit de rétractation de 14 jours.
                Accueil du club : {ACCUEIL.map((a) => `${a.jours.toLowerCase()} ${a.heures}`).join(", ")}.
              </p>
            </fieldset>
      </div>

      <div className="sim__recap sim__recap--compose" aria-live="polite">
        <h2 className="sim__recap-titre">Votre abonnement</h2>
        <div className="sim__mensualite">
          <span className="sim__mensualite-montant">{eur(mensualite)}</span>
          <span className="sim__mensualite-unite">/ mois</span>
        </div>
        <dl className="sim__lignes">
          <div className="sim__ligne"><dt>Formule {duree.label}{duree.gel && <small>Gel possible pendant 1 mois</small>}</dt><dd>{eur(duree.mensuel)}</dd></div>
          {/* La carte se compose avec ce que la personne coche : une ligne par option, qui entre en douceur */}
          {confort ? (
            <div className="sim__ligne sim__ligne--ajout" key={confort.id}>
              <dt><span aria-hidden="true">✓ </span>{confort.nom}<small>Option Confort{confort.note && `, ${confort.note.toLowerCase()}`}</small></dt>
              <dd>Comprise</dd>
            </div>
          ) : (
            <div className="sim__ligne sim__ligne--vide"><dt>Votre option Confort</dt><dd>À choisir</dd></div>
          )}
          {choisies.map((o) => (
            <div className="sim__ligne sim__ligne--ajout" key={o.id}>
              <dt><span aria-hidden="true">✓ </span>{o.nom}<small>Option Premium</small></dt>
              <dd>+{eur(o.mensuel)}</dd>
            </div>
          ))}
          <div className="sim__ligne sim__ligne--fort"><dt>Total par mois</dt><dd>{eur(mensualite)}</dd></div>
          <div className="sim__ligne">
            <dt>Pack starter <small>(une fois{PACK_EN_LIGNE ? "" : ", réglé à l'accueil à votre 1re visite"})</small></dt>
            <dd>{eur(FRAIS.packStarter)}</dd>
          </div>
          <div className="sim__ligne sim__ligne--fort">
            <dt>À régler en ligne aujourd&apos;hui</dt>
            <dd>{eur(mensualite + (PACK_EN_LIGNE ? FRAIS.packStarter : 0))}</dd>
          </div>
        </dl>
        <p className="sim__note" style={{ fontSize: 14 }}>Aperçu : le paiement n&apos;est pas branché sur ces tarifs.</p>
      </div>
    </div>
  );
}
