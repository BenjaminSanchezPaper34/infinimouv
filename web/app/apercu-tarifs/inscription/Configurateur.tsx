"use client";

import { useState } from "react";
import { ACCES, ACCUEIL, FRAIS, HORAIRES, eur } from "@/lib/grille";
import { OFFRE_JANVIER } from "../offre-janvier";
import { PACK_EN_LIGNE } from "@/lib/boutique-deciplus";

/* Grille du projet (centimes). À reporter dans lib/grille.ts une fois validée. */
const DUREES = [
  { id: "1m", label: "1 mois", mensuel: 4290, engagement: "Sans engagement", gel: false },
  { id: "3m", label: "3 mois", mensuel: 3790, engagement: "Engagement 3 mois", gel: true },
  { id: "12m", label: "12 mois", mensuel: 3290, engagement: "Engagement 12 mois", gel: true },
];

/* La 1re option Confort choisie est offerte, chaque option en plus coûte 5 €/mois. */
const CONFORT_SUPPLEMENT = 500;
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
  const [conforts, setConforts] = useState<string[]>([]); // dans l'ordre des clics : la 1re est offerte
  const [cochees, setCochees] = useState<string[]>([]);

  const duree = DUREES.find((x) => x.id === dureeId)!;
  const choisies = PREMIUM.filter((o) => cochees.includes(o.id));
  const pack = OFFRE_JANVIER.packOffert ? 0 : FRAIS.packStarter;
  const supplements = Math.max(0, conforts.length - 1);
  const mensualite = duree.mensuel + supplements * CONFORT_SUPPLEMENT + choisies.reduce((t, o) => t + o.mensuel, 0);
  const confortsChoisis = conforts.map((id) => CONFORT.find((c) => c.id === id)!);
  /* Même règle que sur le site : un seul suivi coaching à la fois, mensuel OU expert. */
  const basculerConfort = (id: string) => {
    if (id === "coaching" && !conforts.includes(id)) setCochees((p) => p.filter((x) => x !== "expert"));
    setConforts((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };
  const basculer = (id: string) => {
    if (id === "expert" && !cochees.includes(id)) setConforts((p) => p.filter((x) => x !== "coaching"));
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
          <legend className="sim__legende">2. Vos options Confort <span className="sim__facultatif">(la 1re est offerte, puis {eur(CONFORT_SUPPLEMENT)}/mois par option en plus)</span></legend>
          <div className="sim__options">
            {CONFORT.map((o) => (
              <label key={o.id} className={`sim-option${conforts.includes(o.id) ? " est-choisi" : ""}`}>
                <input type="checkbox" checked={conforts.includes(o.id)} onChange={() => basculerConfort(o.id)} />
                <span className="sim-option__coche" aria-hidden="true">✓</span>
                <span className="sim-option__corps">
                  <span className="sim-option__nom">{o.nom}</span>
                  {o.note && <span className="sim-option__resume" style={{ fontSize: 14 }}>{o.note}</span>}
                </span>
                <span className="sim-option__prix">
                  {conforts.length === 0 || conforts[0] === o.id ? "Offerte" : <>+{eur(CONFORT_SUPPLEMENT)}<small>/mois</small></>}
                </span>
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
          {confortsChoisis.length === 0 && (
            <div className="sim__ligne sim__ligne--vide"><dt>Votre option Confort</dt><dd>À choisir</dd></div>
          )}
          {confortsChoisis.map((c, n) => (
            <div className="sim__ligne sim__ligne--ajout" key={c.id}>
              <dt><span aria-hidden="true">✓ </span>{c.nom}<small>Option Confort{c.note && `, ${c.note.toLowerCase()}`}</small></dt>
              <dd>{n === 0 ? "Offerte" : `+${eur(CONFORT_SUPPLEMENT)}`}</dd>
            </div>
          ))}
          {choisies.map((o) => (
            <div className="sim__ligne sim__ligne--ajout" key={o.id}>
              <dt><span aria-hidden="true">✓ </span>{o.nom}<small>Option Premium</small></dt>
              <dd>+{eur(o.mensuel)}</dd>
            </div>
          ))}
          <div className="sim__ligne sim__ligne--fort"><dt>Total par mois</dt><dd>{eur(mensualite)}</dd></div>
          <div className="sim__ligne">
            <dt>Pack starter <small>({OFFRE_JANVIER.packOffert ? `offert ${OFFRE_JANVIER.dates}` : "une fois"})</small></dt>
            <dd>{OFFRE_JANVIER.packOffert && <s style={{ opacity: 0.7, fontWeight: 400 }}>{eur(FRAIS.packStarter)}</s>} {eur(pack)}</dd>
          </div>
          <div className="sim__ligne sim__ligne--fort">
            <dt>À régler en ligne aujourd&apos;hui</dt>
            <dd>{eur(mensualite + (PACK_EN_LIGNE ? pack : 0))}</dd>
          </div>
        </dl>
        <p className="sim__note" style={{ fontSize: 14 }}>Aperçu : le paiement n&apos;est pas branché sur ces tarifs.</p>
      </div>
    </div>
  );
}
