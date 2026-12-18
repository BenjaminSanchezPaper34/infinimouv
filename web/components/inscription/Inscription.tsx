"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { ACCES, ACCUEIL, DUREES, FAMILLES, FRAIS, HORAIRES, PRESTATIONS, basculerPrestation, calculer, clubOuvert, eur, nettoyerPrestations, type AccesId, type DureeId } from "@/lib/grille";
import { OFFRE, offreEnCours } from "@/lib/offre";
import SignaturePad from "./SignaturePad";
import { MODE_INSCRIPTION, PACK_EN_LIGNE, lienBoutique, prestationDeciplus } from "@/lib/boutique-deciplus";
import Bienvenue from "./Bienvenue";

/* ------------------------------------------------------------------
   Inscription en ligne, sur une seule page : on compose sa formule
   (le simulateur), puis on remplit le contrat papier du club
   (CONTRAT-A4-INFINIMOUV) dans le même ordre, et on signe.
   Le récapitulatif vert suit la saisie et porte le bouton de paiement.

   DÉMONSTRATION : rien ne part nulle part. Les points de branchement
   Deciplus (fiche adhérent, empreinte bancaire du dépôt, prélèvements,
   envoi du QR code) sont marqués « DECIPLUS » dans le code.
   ------------------------------------------------------------------ */

const CLE_DOSSIER = "im-inscription-demo"; // sessionStorage : survit à un rechargement
const CONTRAT_PDF = "/documents/contrat-inscription-infini-mouv.pdf";

type Dossier = {
  duree: DureeId;
  options: string[];
  acces: AccesId;
  renouvellement: boolean;
  nom: string;
  prenom: string;
  naissance: string;
  tel: string;
  email: string;
  adresse: string;
  cp: string;
  ville: string;
  profession: string;
  parrainage: boolean;
  parrain: string;
  representant: string;
  mode: "cb" | "sepa";
  iban: string;
  bic: string;
  photo: string;
  cgv: boolean;
  sante: boolean;
  autorisation: boolean;
  demarrage: boolean;
  newsletter: boolean;
  mention: string;
};

const VIERGE: Dossier = {
  duree: "12m", options: [], acces: "qr", renouvellement: false,
  nom: "", prenom: "", naissance: "", tel: "", email: "",
  adresse: "", cp: "", ville: "", profession: "",
  parrainage: false, parrain: "", representant: "",
  mode: "cb", iban: "", bic: "", photo: "", cgv: false, sante: false, autorisation: false,
  demarrage: false, newsletter: false, mention: "",
};

/** Âge révolu à partir d'une date AAAA-MM-JJ. */
function age(naissance: string) {
  const n = new Date(naissance);
  if (Number.isNaN(n.getTime())) return null;
  const a = new Date();
  let ans = a.getFullYear() - n.getFullYear();
  if (a.getMonth() < n.getMonth() || (a.getMonth() === n.getMonth() && a.getDate() < n.getDate())) ans--;
  return ans;
}

/** IBAN : format puis clé de contrôle (modulo 97). */
function ibanValide(brut: string) {
  const iban = brut.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const chiffres = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let reste = 0;
  for (const c of chiffres) reste = (reste * 10 + Number(c)) % 97;
  return reste === 1;
}

/** Photo choisie : recadrée au carré et réduite à 400 px (JPEG ~60 Ko),
    format exigé par Deciplus (carré, 200 px minimum, 250 Ko maximum). */
function lirePhoto(fichier: File): Promise<string> {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => {
      const cote = Math.min(img.width, img.height);
      const c = document.createElement("canvas");
      c.width = c.height = 400;
      c.getContext("2d")?.drawImage(img, (img.width - cote) / 2, (img.height - cote) / 2, cote, cote, 0, 0, 400, 400);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = ko;
    img.src = URL.createObjectURL(fichier);
  });
}

/** Contrôle de tout le contrat : renvoie { champ: message }. */
function controler(d: Dossier, signee: boolean) {
  const e: Record<string, string> = {};
  const ans = age(d.naissance);
  if (!d.prenom.trim()) e.prenom = "Indiquez votre prénom.";
  if (!d.nom.trim()) e.nom = "Indiquez votre nom.";
  if (ans === null) e.naissance = "Indiquez votre date de naissance.";
  else if (ans < 14 || ans > 110) e.naissance = "Vérifiez votre date de naissance.";
  if (!/^(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(d.tel.trim())) e.tel = "Un numéro de portable valide, par exemple 06 12 34 56 78.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = "Une adresse e-mail valide.";
  if (!d.adresse.trim()) e.adresse = "Indiquez votre adresse.";
  if (!/^\d{5}$/.test(d.cp.trim())) e.cp = "5 chiffres.";
  if (!d.ville.trim()) e.ville = "Indiquez votre ville.";
  if (d.parrainage && !d.parrain.trim()) e.parrain = "Le nom de votre parrain ou marraine.";
  if (ans !== null && ans < 18) {
    if (!d.representant.trim()) e.representant = "Nom et prénom d'un parent ou tuteur.";
    if (!d.autorisation) e.autorisation = "L'autorisation parentale est obligatoire.";
  }
  if (!d.cgv) e.cgv = "Merci d'accepter les conditions générales.";
  if (d.mode === "sepa" && !ibanValide(d.iban)) e.iban = "Un IBAN valide, par exemple FR76 3000 6000 0112 3456 7890 189.";
  if (d.mode === "sepa" && !/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(d.bic.replace(/\s+/g, "").toUpperCase())) e.bic = "Le BIC de votre banque (8 ou 11 caractères), indiqué sur votre RIB.";
  if (!d.sante) e.sante = "Cet engagement est obligatoire.";
  if (d.mention.trim().toLowerCase().replace(/\s+/g, " ") !== "lu et approuvé") e.mention = "Recopiez exactement « lu et approuvé ».";
  if (!signee) e.signature = "Signez dans le cadre.";
  return e;
}

export default function Inscription() {
  const [d, setD] = useState<Dossier>(VIERGE);
  const [signature, setSignature] = useState<string | null>(null);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoi, setEnvoi] = useState(false);
  const [fini, setFini] = useState(false);
  const [echec, setEchec] = useState<string | null>(null);
  const [pret, setPret] = useState(false);
  const [ouvert, setOuvert] = useState(true);
  const haut = useRef<HTMLDivElement>(null);
  const depart = useRef<Dossier | null>(null);
  const commence = useRef(false);

  // Club ouvert ou fermé, à la minute près (heure de Paris) : conditionne l'accès immédiat.
  useEffect(() => {
    const lire = () => setOuvert(clubOuvert());
    lire();
    const id = window.setInterval(lire, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Reprise d'un dossier en cours (rechargement de la page).
  useEffect(() => {
    let repris: Partial<Dossier> = {};
    try { repris = JSON.parse(sessionStorage.getItem(CLE_DOSSIER) || "{}"); } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique au montage (stockage navigateur)
    setD({ ...VIERGE, ...repris, options: nettoyerPrestations(repris.options ?? []), mention: "" });
    setPret(true);
  }, []);

  // Première saisie du visiteur : l'inscription commence (une seule fois).
  useEffect(() => {
    if (!pret) return;
    if (!depart.current) { depart.current = d; return; }
    if (depart.current !== d && !commence.current) { commence.current = true; track("inscription_debut"); }
  }, [d, pret, fini]);

  useEffect(() => {
    if (!pret || fini) return;
    try { sessionStorage.setItem(CLE_DOSSIER, JSON.stringify({ ...d, mention: "" })); } catch {}
  }, [d, pret, fini]);

  const calc = useMemo(() => calculer(d.duree, d.options, d.acces), [d.duree, d.options, d.acces]);
  const boutique = MODE_INSCRIPTION === "boutique";
  /* Pack starter réglé à l'accueil tant que les prestations Deciplus en ligne ne l'incluent pas. */
  const packAccueil = boutique && !PACK_EN_LIGNE;
  /* Mode boutique : n° de la prestation Deciplus correspondant à la formule (null si absente). */
  const produit = prestationDeciplus(d.duree, calc.nbConfort, calc.nbPremium);
  const mineur = !!d.naissance && (age(d.naissance) ?? 99) < 18;
  const promo = offreEnCours();
  const nbErreurs = Object.keys(erreurs).length;

  const maj = <K extends keyof Dossier>(k: K, v: Dossier[K]) => {
    setD((p) => ({ ...p, [k]: v }));
    setErreurs((p) => { if (!p[k]) return p; const n = { ...p }; delete n[k]; return n; });
  };

  const basculerOption = (id: string) =>
    maj("options", basculerPrestation(d.options, id));

  const signer = () => {
    const e = controler(d, !!signature);
    setErreurs(e);
    if (Object.keys(e).length) {
      // Amène le premier champ en erreur sous les yeux (et le focus clavier).
      track("inscription_incomplete", { manques: Object.keys(e).length });
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>("[aria-invalid='true']");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      });
      return;
    }
    // DECIPLUS : création de la fiche adhérent + contrat signé (PDF), empreinte
    // bancaire du dépôt, mandat de prélèvement, puis envoi du QR code.
    track("inscription_signee", {
      duree: d.duree, acces: d.acces, options: d.options.length, mode: d.mode,
      renouvellement: d.renouvellement, demarrage: d.demarrage, montant: calc.aujourdhui / 100,
    });
    setEnvoi(true);
    setEchec(null);
    // Envoi au serveur (/api/inscription) : il contrôle de nouveau le dossier puis crée
    // la fiche, le mandat et le panier dans Deciplus (mode démonstration sans clé API).
    fetch("/api/inscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...d, signature }),
    })
      .then(async (rep) => {
        const r = await rep.json().catch(() => ({ ok: false, message: "Réponse illisible du serveur." }));
        if (r.ok) {
          try { sessionStorage.removeItem(CLE_DOSSIER); } catch {}
          if (r.paiementUrl) { window.location.href = r.paiementUrl; return; }
          setFini(true);
          haut.current?.scrollIntoView({ behavior: "smooth" });
          return;
        }
        if (r.erreurs) { setErreurs(r.erreurs); return; }
        setEchec(r.message || "L'inscription n'a pas pu aboutir. Réessayez ou contactez le club.");
      })
      .catch(() => setEchec("Connexion impossible. Vérifiez votre réseau puis réessayez."))
      .finally(() => setEnvoi(false));
  };

  /* Carte à choix unique (durée, accès, type d'inscription, règlement). */
  const choix = (nom: string, actif: boolean, onChoisir: () => void, titre: string, prix?: React.ReactNode, note?: string) => (
    <label key={titre} className={`sim-duree${actif ? " est-choisi" : ""}`}>
      <input type="radio" name={nom} checked={actif} onChange={onChoisir} />
      <span className="sim-duree__label">{titre}</span>
      {prix && <span className="sim-duree__prix">{prix}</span>}
      {note && <span className="sim-duree__engagement">{note}</span>}
    </label>
  );

  /* Champ texte : libellé, saisie, message d'erreur relié. */
  const champ = (
    k: keyof Dossier, label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {}, large = false,
  ) => (
    <label className={`champ${large ? " champ--large" : ""}`}>
      <span className="champ__label">{label}</span>
      <input
        className="champ__saisie"
        value={d[k] as string}
        onChange={(ev) => maj(k, ev.target.value as never)}
        aria-invalid={!!erreurs[k]}
        aria-describedby={erreurs[k] ? `err-${k}` : undefined}
        {...props}
      />
      {erreurs[k] && <span className="champ__erreur" id={`err-${k}`}>{erreurs[k]}</span>}
    </label>
  );

  /* Case à cocher au style des options du simulateur. */
  const engagement = (k: keyof Dossier, children: React.ReactNode, obligatoire = true) => (
    <label className={`sim-option sim-option--texte${d[k] ? " est-choisi" : ""}`}>
      <input
        type="checkbox"
        checked={d[k] as boolean}
        onChange={(ev) => maj(k, ev.target.checked as never)}
        aria-invalid={!!erreurs[k]}
        aria-describedby={erreurs[k] ? `err-${k}` : undefined}
      />
      <span className="sim-option__coche" aria-hidden="true">✓</span>
      <span className="sim-option__corps">
        <span className="sim-option__texte">
          {children}
          {!obligatoire && <span className="sim__facultatif"> (facultatif)</span>}
        </span>
        {erreurs[k] && <span className="champ__erreur" id={`err-${k}`}>{erreurs[k]}</span>}
      </span>
    </label>
  );

  if (fini) {
    return (
      <div ref={haut} className="sim-fin">
        <Bienvenue prenom={d.prenom.trim() || "vous"} graine={`${d.prenom}${d.nom}${d.email}`} badge={d.acces === "badge"} />
      </div>
    );
  }

  return (
    <div ref={haut}>

      <div className="sim sim--inscription" data-reveal>
        {/* ================= Formule, puis contrat ================= */}
        <div className="sim__choix">
          <fieldset className="sim__bloc">
            <legend className="sim__legende">1. Votre durée</legend>
            <div className="sim__durees" role="radiogroup" aria-label="Durée d'abonnement">
              {DUREES.map((x) => choix("duree", d.duree === x.id, () => maj("duree", x.id), x.label, <>{eur(x.mensuel)}<small>/mois</small></>, x.engagement))}
            </div>
          </fieldset>

          <fieldset className="sim__bloc">
            <legend className="sim__legende">2. Vos options <span className="sim__facultatif">(à la carte, cochez celles qui vous intéressent)</span></legend>
            {FAMILLES.map((f) => (
              <div className="sim__famille" key={f.nom}>
                <h3 className="sim__famille-titre">{f.nom} <span className="sim__famille-tarif">{f.tarif}</span></h3>
                <div className="sim__options">
                  {PRESTATIONS.filter((p) => p.famille === f.nom).map((p) => (
                    <label key={p.id} className={`sim-option${d.options.includes(p.id) ? " est-choisi" : ""}`}>
                      <input type="checkbox" checked={d.options.includes(p.id)} onChange={() => basculerOption(p.id)} />
                      <span className="sim-option__coche" aria-hidden="true">✓</span>
                      <span className="sim-option__corps"><span className="sim-option__nom">{p.nom}</span></span>
                      <span className="sim-option__prix">+{eur(p.mensuel)}<small>/mois</small></span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <p className="sim__apropos">Suivi coaching : mensuel ou expert, une seule formule à la fois. Choisir l&apos;une remplace l&apos;autre.</p>
          </fieldset>

          <fieldset className="sim__bloc">
            <legend className="sim__legende">3. Votre accès au club</legend>
            <div className="sim__acces" role="radiogroup" aria-label="Moyen d'accès au club">
              {ACCES.map((a) => choix("acces", d.acces === a.id, () => maj("acces", a.id), a.nom,
                "Compris dans le pack starter",
                a.id === "qr" ? "Sur votre téléphone, dès l'inscription" : "Nominatif, à retirer à l'accueil"))}
            </div>
            <p className="sim__apropos">En cas de perte, détérioration ou vol : remplacement du QR code {eur(ACCES[0].remplacement)}, du badge {eur(ACCES[1].remplacement)}.</p>
            <p className="sim__apropos">
              Accueil du club : {ACCUEIL.map((a) => `${a.jours.toLowerCase()} ${a.heures}`).join(", ")}.
              Accès libre de {HORAIRES.ouverture}h à {HORAIRES.fermeture}h, 7j/7.
            </p>
          </fieldset>

          {boutique ? (
            <fieldset className="sim__bloc">
              <legend className="sim__legende">4. La suite, en 3 minutes</legend>
              <ol className="sim__etapes">
                <li>
                  <strong>Créez votre compte membre, en 1 minute.</strong> Le plus rapide : « S&apos;inscrire avec Google »,
                  sans mot de passe à retenir. Ce compte vous servira ensuite pour votre QR code d&apos;accès et vos réservations de cours.
                  Déjà adhérent ? Cliquez sur « Connexion ».
                </li>
                <li><strong>Vérifiez votre formule et payez par carte</strong> : la 1re mensualité aujourd&apos;hui, puis chaque mois automatiquement sur la même carte. Vous acceptez les conditions générales au moment de payer.</li>
                <li><strong>Venez vous entraîner</strong> : votre QR code est dans l&apos;appli Xplor Active. Badge, photo et séance coaching start se règlent à l&apos;accueil.</li>
              </ol>
              <p className="sim__apropos">
                Engagement selon la durée choisie, résiliation après engagement avec un préavis d&apos;un mois, droit de rétractation de 14 jours.
                Accueil du club : {ACCUEIL.map((a) => `${a.jours.toLowerCase()} ${a.heures}`).join(", ")}.
              </p>
            </fieldset>
          ) : (<>
          <fieldset className="sim__bloc">
            <legend className="sim__legende">4. Vos coordonnées</legend>
            <div className="sim__acces sim__acces--serre" role="radiogroup" aria-label="Type d'inscription">
              {choix("type", !d.renouvellement, () => maj("renouvellement", false), "Première inscription")}
              {choix("type", d.renouvellement, () => maj("renouvellement", true), "Renouvellement", undefined, "Je suis déjà adhérent")}
            </div>
            <div className="champs">
              {champ("prenom", "Prénom", { autoComplete: "given-name" })}
              {champ("nom", "Nom", { autoComplete: "family-name" })}
              {champ("naissance", "Date de naissance", { type: "date", autoComplete: "bday" })}
              {champ("tel", "Téléphone portable", { type: "tel", inputMode: "tel", autoComplete: "tel" })}
              {champ("email", "E-mail", { type: "email", inputMode: "email", autoComplete: "email" }, true)}
              {champ("adresse", "Adresse", { autoComplete: "street-address" }, true)}
              {champ("cp", "Code postal", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 5 })}
              {champ("ville", "Ville", { autoComplete: "address-level2" })}
              {champ("profession", "Profession (facultatif)", { autoComplete: "organization-title" }, true)}
              <div className="champ champ--large">
                <span className="champ__label">Votre photo (facultatif)</span>
                <span className="photo">
                  {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local (data URL) */}
                  {d.photo && <img className="photo__apercu" src={d.photo} alt="Votre photo" width={64} height={64} />}
                  <label className="photo__bouton">
                    {d.photo ? "Changer la photo" : "Ajouter une photo"}
                    <input
                      type="file" accept="image/*" capture="user" className="photo__fichier"
                      onChange={async (ev) => { const f = ev.target.files?.[0]; if (f) { try { maj("photo", await lirePhoto(f)); } catch {} } }}
                    />
                  </label>
                </span>
                <span className="sim__apropos">Elle apparaîtra sur votre fiche au club. Sinon, elle sera prise lors de votre séance coaching start.</span>
              </div>
            </div>

            {mineur && (
              <div className="sim__encadre sim__encadre--alerte">
                <p><strong>Vous avez moins de 18 ans :</strong> l&apos;inscription se fait avec l&apos;accord d&apos;un parent ou tuteur, qui signe le contrat (article 7).</p>
                <div className="champs">{champ("representant", "Parent ou tuteur (nom et prénom)", { autoComplete: "off" }, true)}</div>
              </div>
            )}

            <p className="sim__sous-legende">Parrainage</p>
            <div className="bascule" role="radiogroup" aria-label="Venez-vous de la part d'un adhérent ?">
              <label className={!d.parrainage ? "est-choisi" : ""}>
                <input type="radio" name="parrainage" checked={!d.parrainage} onChange={() => maj("parrainage", false)} /> Non
              </label>
              <label className={d.parrainage ? "est-choisi" : ""}>
                <input type="radio" name="parrainage" checked={d.parrainage} onChange={() => maj("parrainage", true)} /> Oui, un adhérent m&apos;a parrainé
              </label>
            </div>
            {d.parrainage && <div className="champs">{champ("parrain", "Nom de votre parrain ou marraine", {}, true)}</div>}
          </fieldset>

          <fieldset className="sim__bloc">
            <legend className="sim__legende">5. Votre règlement</legend>
            <div className="sim__acces" role="radiogroup" aria-label="Règlement des mensualités">
              {choix("mode", d.mode === "cb", () => maj("mode", "cb"), "Carte bancaire", undefined, "Prélevée automatiquement chaque mois")}
              {choix("mode", d.mode === "sepa", () => maj("mode", "sepa"), "Prélèvement SEPA", undefined, "Mandat sur votre compte (IBAN)")}
            </div>
            {d.mode === "sepa" && (
              <div className="champs">
                {champ("iban", "IBAN du compte à prélever", { autoComplete: "off", autoCapitalize: "characters", spellCheck: false }, true)}
                {champ("bic", "BIC", { autoComplete: "off", autoCapitalize: "characters", spellCheck: false, maxLength: 11 })}
              </div>
            )}
            <p className="sim__apropos">
              {d.mode === "sepa"
                ? "Le pack starter et la 1re mensualité se règlent par carte aujourd'hui ; les mensualités suivantes sont prélevées sur ce compte. Vous recevrez votre mandat par e-mail."
                : "Chèque, espèces ou paiement de l'année en une fois : l'inscription se fait alors à l'accueil du club."}
            </p>
            <div className="sim__encadre">
              <p><strong>Dépôt de garantie : empreinte de carte à 0 €.</strong> Votre carte est simplement enregistrée, rien n&apos;est débité au titre de la caution (article 6.3).</p>
            </div>
          </fieldset>

          <fieldset className="sim__bloc">
            <legend className="sim__legende">6. Vos engagements</legend>
            <div className="sim__options">
              {engagement("cgv", <>J&apos;ai lu et j&apos;accepte les <a href={CONTRAT_PDF} target="_blank" rel="noopener">conditions générales de vente</a> et le règlement intérieur affiché au club.</>)}
              {engagement("sante", <>Mon état de santé me permet de pratiquer le sport. En cas de problème de santé, je remettrai au club un certificat médical d&apos;aptitude (article 8).</>)}
              {mineur && engagement("autorisation", <>Mon parent ou tuteur{d.representant ? `, ${d.representant},` : ""} autorise mon inscription et signe ce contrat.</>)}
              {engagement("demarrage", <>Je souhaite accéder au club dès aujourd&apos;hui, sans attendre la fin du délai de rétractation de 14 jours. Si je me rétracte, je réglerai la période déjà utilisée.</>, false)}
              {d.demarrage && !ouvert && (
                <div className="sim__encadre sim__encadre--alerte sim__encadre--serre" role="status">
                  {d.acces === "badge" ? (
                    <>
                      <p>
                        <strong>Le club est fermé en ce moment</strong> (accès de {HORAIRES.ouverture}h à {HORAIRES.fermeture}h) :
                        votre badge ne pourra être retiré à l&apos;accueil qu&apos;à la réouverture.
                        Avec le QR code, au même prix, vous entrez dès {HORAIRES.ouverture}h, directement depuis votre téléphone.
                      </p>
                      <button type="button" className="sim__encadre-bouton" onClick={() => { maj("acces", "qr"); track("inscription_bascule_qr"); }}>
                        Passer au QR code
                      </button>
                    </>
                  ) : (
                    <p><strong>Le club est fermé en ce moment :</strong> votre QR code fonctionnera dès la réouverture, à {HORAIRES.ouverture}h.</p>
                  )}
                </div>
              )}
              {engagement("newsletter", <>Je souhaite recevoir la newsletter du club par e-mail (offres et actualités).</>, false)}
            </div>
            <p className="sim__apropos">
              Le club vous invite à souscrire une assurance responsabilité civile personnelle (article 9).
              Vos données restent au club et dans son logiciel de gestion (articles 14 et 15).
            </p>
          </fieldset>

          <fieldset className="sim__bloc">
            <legend className="sim__legende">7. Votre signature</legend>
            <div className="champs">
              <label className="champ champ--large">
                <span className="champ__label">Recopiez la mention « lu et approuvé »</span>
                <input
                  className="champ__saisie champ__saisie--manuscrit"
                  value={d.mention}
                  onChange={(ev) => maj("mention", ev.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
                  aria-invalid={!!erreurs.mention}
                  aria-describedby={erreurs.mention ? "err-mention" : undefined}
                />
                {erreurs.mention && <span className="champ__erreur" id="err-mention">{erreurs.mention}</span>}
              </label>
              <div className="champ champ--large">
                <span className="champ__label">{mineur ? "Signature du parent ou tuteur" : "Votre signature"}</span>
                <SignaturePad onChange={(png) => { setSignature(png); setErreurs((p) => { const n = { ...p }; delete n.signature; return n; }); }} />
                {erreurs.signature && <span className="champ__erreur" aria-invalid="true" tabIndex={-1}>{erreurs.signature}</span>}
              </div>
            </div>
            <p className="sim__apropos">Fait le {new Date().toLocaleDateString("fr-FR")} à Agde, en ligne.</p>
          </fieldset>
          </>)}
        </div>

        {/* ================= Récapitulatif ================= */}
        <div className="sim__recap" aria-live="polite">
          <h2 className="sim__recap-titre">Votre abonnement</h2>

          <div className="sim__mensualite">
            <span className="sim__mensualite-montant">{eur(calc.mensualite)}</span>
            <span className="sim__mensualite-unite">/ mois</span>
          </div>
          <p className="sim__mensualite-detail">
            {calc.duree.label} · {eur(calc.duree.mensuel)}
            {calc.nbConfort > 0 && ` + ${calc.nbConfort} option${calc.nbConfort > 1 ? "s" : ""} Confort ${eur(calc.nbConfort * 500)}`}
            {calc.nbPremium > 0 && ` + ${calc.nbPremium} option${calc.nbPremium > 1 ? "s" : ""} Premium ${eur(calc.nbPremium * 1500)}`}
          </p>

          <dl className="sim__lignes">
            <div className="sim__ligne">
              <dt>1re mensualité</dt>
              <dd>{eur(calc.mensualite)}</dd>
            </div>
            <div className="sim__ligne">
              <dt>Pack starter <small>(une fois : frais d&apos;inscription, {calc.acces.id === "qr" ? "QR code" : "badge"}, séance coaching start{packAccueil ? ", réglé à l'accueil à votre 1re visite" : " à réserver à l'accueil"})</small></dt>
              <dd>{eur(FRAIS.packStarter)}</dd>
            </div>
            <div className="sim__ligne sim__ligne--fort">
              <dt>{packAccueil ? "À régler en ligne aujourd'hui" : "À régler aujourd'hui"}</dt>
              <dd>{eur(packAccueil ? calc.mensualite : calc.aujourdhui)}</dd>
            </div>
            {!boutique && (
              <div className="sim__ligne sim__ligne--depot">
                <dt>Dépôt de garantie <small>(empreinte de carte, rien n&apos;est débité)</small></dt>
                <dd>{eur(0)}</dd>
              </div>
            )}
          </dl>

          {promo && <p className="sim__recap-offre">{OFFRE.bandeau.accroche} : {OFFRE.bandeau.offre.toLowerCase()} {OFFRE.bandeau.condition}.</p>}

          {nbErreurs > 0 && (
            <p className="sim__recap-alerte" role="alert">
              {nbErreurs === 1 ? "Il manque une information" : `Il manque ${nbErreurs} informations`} dans le contrat.
            </p>
          )}
          {echec && <p className="sim__recap-alerte" role="alert">{echec}</p>}
          {boutique ? (
            produit ? (<>
              <a className="btn btn--solid sim__cta" href={lienBoutique(produit)} onClick={() => track("inscription_boutique", { duree: d.duree, confort: calc.nbConfort, premium: calc.nbPremium, produit })}>
                Continuer vers le paiement sécurisé
              </a>
              <p className="sim__note">Dernière étape : votre compte membre (connexion Google possible), puis le paiement par carte.</p>
            </>) : (
              <p className="sim__recap-alerte" role="status">
                Cette combinaison d&apos;options se souscrit à l&apos;accueil du club, ou par téléphone au 09 86 67 38 38.
              </p>
            )
          ) : (<>
          <button type="button" className="btn btn--solid sim__cta" onClick={signer} disabled={envoi}>
            {envoi ? "Validation…" : `Signer et payer ${eur(calc.aujourdhui)}`}
          </button>
          </>)}
          <p className="sim__note">
            {boutique ? "Paiement sur l'espace membre sécurisé du club (logiciel Deciplus)." : "Démonstration : aucune donnée n'est envoyée, aucun paiement n'est débité."}
            Résiliation après engagement avec un préavis d&apos;un mois.
          </p>
        </div>
      </div>
    </div>
  );
}
