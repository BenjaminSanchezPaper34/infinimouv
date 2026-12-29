"use client";

/* ------------------------------------------------------------------
   Formulaire de résiliation en ligne (page /resilier-mon-abonnement).
   Deux écrans : les informations, puis un récapitulatif modifiable d'où part la
   notification (article D. 215-3 du Code de la consommation).
   Mêmes briques visuelles que l'inscription en ligne (champ, bascule,
   sim-option) ; contrôle partagé avec le serveur (lib/resiliation.ts).
   ------------------------------------------------------------------ */

import { useRef, useState } from "react";
import { FORMULAIRE_VIDE, aujourdhuiIso, controlerResiliation, type FormulaireResiliation } from "@/lib/resiliation";

/* Motif facultatif. Aucune donnée de santé demandée en clair : ce cas est regroupé avec l'article 11.3. */
const AUTRE = "Autre raison";
const MOTIFS = [
  "Le prix",
  "Je n'ai plus le temps de venir",
  "Je déménage",
  "Je change de salle",
  "Le club ne me convient pas",
  "Cas prévu à l'article 11.3 du contrat (justificatif à fournir)",
  AUTRE,
];

const dateFr = (iso: string) => iso.split("-").reverse().join("/");

type Recu = { reference: string; recuLe: string; demo?: boolean; accuse?: boolean };

export default function FormulaireResiliation() {
  const [f, setF] = useState<FormulaireResiliation>(FORMULAIRE_VIDE);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoi, setEnvoi] = useState(false);
  const [echec, setEchec] = useState<string | null>(null);
  const [recu, setRecu] = useState<Recu | null>(null);
  const [recap, setRecap] = useState(false);
  const [raison, setRaison] = useState("");
  const [piege, setPiege] = useState("");
  const haut = useRef<HTMLDivElement>(null);

  const maj = <K extends keyof FormulaireResiliation>(k: K, v: FormulaireResiliation[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    if (erreurs[k]) setErreurs((e) => { const n = { ...e }; delete n[k]; return n; });
  };

  const allerA = (versRecap: boolean) => {
    setEchec(null);
    setRecap(versRecap);
    setTimeout(() => { haut.current?.scrollIntoView({ block: "start" }); haut.current?.focus({ preventScroll: true }); });
  };

  const envoyer = (ev: React.FormEvent) => {
    ev.preventDefault();
    // Le clic final sur le récapitulatif vaut confirmation : pas de case à cocher en plus.
    const demande = { ...f, motif: raison === AUTRE && f.motif.trim() ? `${AUTRE} : ${f.motif.trim()}` : raison, confirmation: true };
    const e = controlerResiliation(demande);
    setErreurs(e);
    if (Object.keys(e).length) {
      // On amène le visiteur sur le premier champ à corriger.
      setRecap(false);
      setTimeout(() => document.querySelector<HTMLElement>(`[name="${Object.keys(e)[0]}"]`)?.focus());
      return;
    }
    if (!recap) { allerA(true); return; }
    setEnvoi(true);
    setEchec(null);
    fetch("/api/resiliation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...demande, site: piege }),
    })
      .then(async (rep) => {
        const r = await rep.json().catch(() => ({ ok: false }));
        if (r.ok) {
          setRecu({ reference: r.reference ?? "", recuLe: r.recuLe ?? "", demo: r.demo, accuse: r.accuse });
          haut.current?.scrollIntoView({ behavior: "smooth" });
          return;
        }
        if (r.erreurs) { setErreurs(r.erreurs); setRecap(false); return; }
        setEchec(r.message || "Votre demande n'a pas pu être envoyée. Réessayez, ou contactez le club.");
      })
      .catch(() => setEchec("Connexion impossible. Vérifiez votre réseau puis réessayez."))
      .finally(() => setEnvoi(false));
  };

  /* Champ texte : libellé, saisie, erreur reliée. */
  const champ = (k: keyof FormulaireResiliation, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, large = false) => (
    <label className={`champ${large ? " champ--large" : ""}`}>
      <span className="champ__label">{label}</span>
      <input
        className="champ__saisie"
        name={k}
        value={f[k] as string}
        onChange={(ev) => maj(k, ev.target.value as never)}
        aria-invalid={!!erreurs[k]}
        aria-describedby={erreurs[k] ? `err-${k}` : undefined}
        {...props}
      />
      {erreurs[k] && <span className="champ__erreur" id={`err-${k}`}>{erreurs[k]}</span>}
    </label>
  );

  if (recu) {
    return (
      <div ref={haut} className="form-success resil__recu" role="status">
        <div className="form-success__check" aria-hidden="true">✓</div>
        <h2>Votre demande de résiliation est bien reçue</h2>
        {recu.recuLe && <p>Reçue le <strong>{recu.recuLe}</strong> (heure de Paris).</p>}
        {recu.reference && <p>Référence : <strong>{recu.reference}</strong></p>}
        <p>
          {recu.demo
            ? "Démonstration : aucun e-mail n'est parti. En service, un accusé de réception est envoyé à votre adresse."
            : recu.accuse === false
              ? "Le club a bien reçu votre demande, mais l'accusé de réception n'a pas pu être envoyé : notez cette référence."
              : `Un accusé de réception vient de vous être envoyé à ${f.email}. Gardez-le : il vaut preuve de la date de votre demande.`}
        </p>
        <p>Le club vous confirmera par écrit la date à laquelle votre contrat prend fin.</p>
      </div>
    );
  }

  if (recap) {
    const lignes: [string, string][] = [
      ["Adhérent", `${f.prenom} ${f.nom}`],
      ["Date de naissance", dateFr(f.naissance)],
      ["Téléphone", f.tel],
      ["E-mail", f.email],
      ["Date d'effet souhaitée", f.effet === "date" ? dateFr(f.date) : "Au plus tôt"],
      ["Motif", raison ? (raison === AUTRE && f.motif.trim() ? f.motif.trim() : raison) : "Non précisé"],
    ];
    return (
      <div ref={haut} tabIndex={-1} className="resil__ancre">
        <form className="resil" onSubmit={envoyer}>
          <h2 className="sim__legende">Vérifiez votre demande</h2>
          <dl className="resil__recap">
            {lignes.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="sim__apropos">
            La date de fin réelle dépend de votre engagement et du préavis d&apos;un mois. Le club vous la confirmera par écrit.
          </p>
          {echec && <p className="form__error" role="alert">{echec}</p>}
          <div className="resil__actions">
            <button type="submit" className="btn btn--solid resil__envoyer" disabled={envoi}>
              {envoi ? "Envoi en cours..." : "Envoyer ma demande de résiliation"}
            </button>
            <button type="button" className="btn btn--ghost resil__envoyer" onClick={() => allerA(false)} disabled={envoi}>Modifier</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div ref={haut} tabIndex={-1} className="resil__ancre">
      <form className="resil" onSubmit={envoyer} noValidate>
        <fieldset className="sim__bloc">
          <legend className="sim__legende">1. Qui êtes-vous ?</legend>
          <p className="sim__apropos resil__aide">Ces informations permettent au club de retrouver votre contrat.</p>
          <div className="champs">
            {champ("prenom", "Prénom", { autoComplete: "given-name" })}
            {champ("nom", "Nom", { autoComplete: "family-name" })}
            {champ("naissance", "Date de naissance", { type: "date", autoComplete: "bday", max: aujourdhuiIso() })}
            {champ("tel", "Téléphone", { type: "tel", autoComplete: "tel", inputMode: "tel" })}
            {champ("email", "E-mail (pour l'accusé de réception)", { type: "email", autoComplete: "email", inputMode: "email" }, true)}
          </div>
        </fieldset>

        <fieldset className="sim__bloc">
          <legend className="sim__legende">2. Date d&apos;effet souhaitée</legend>
          <div className="bascule" role="radiogroup">
            <label className={f.effet === "plus-tot" ? "est-choisi" : ""}>
              <input type="radio" name="effet" checked={f.effet === "plus-tot"} onChange={() => maj("effet", "plus-tot")} />
              Au plus tôt
            </label>
            <label className={f.effet === "date" ? "est-choisi" : ""}>
              <input type="radio" name="effet" checked={f.effet === "date"} onChange={() => maj("effet", "date")} />
              À une date précise
            </label>
          </div>
          {f.effet === "date" && <div className="champs">{champ("date", "Date souhaitée", { type: "date", min: aujourdhuiIso() })}</div>}
          <p className="sim__apropos resil__aide">
            La date de fin réelle dépend de votre contrat (engagement en cours, préavis). Le club vous la confirmera par écrit.
          </p>
        </fieldset>

        <fieldset className="sim__bloc">
          <legend className="sim__legende">3. Motif <span className="sim__facultatif">(facultatif)</span></legend>
          <label className="champ">
            <span className="champ__label">Pourquoi partez-vous ?</span>
            <select className="champ__saisie" name="raison" value={raison} onChange={(ev) => setRaison(ev.target.value)}>
              <option value="">Je ne souhaite pas préciser</option>
              {MOTIFS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          {raison === AUTRE && (
            <label className="champ resil__precision">
              <span className="champ__label">Précisez si vous le souhaitez</span>
              <textarea className="champ__saisie resil__motif" name="motif" rows={3} maxLength={900} value={f.motif} onChange={(ev) => maj("motif", ev.target.value)} />
            </label>
          )}
        </fieldset>

        {/* Champ piège invisible pour les robots (jamais vu ni rempli par un humain). */}
        <div className="resil__piege" aria-hidden="true">
          <label>Site web <input tabIndex={-1} autoComplete="off" value={piege} onChange={(ev) => setPiege(ev.target.value)} /></label>
        </div>

        <button type="submit" className="btn btn--solid resil__envoyer">Vérifier ma demande</button>
      </form>
    </div>
  );
}
