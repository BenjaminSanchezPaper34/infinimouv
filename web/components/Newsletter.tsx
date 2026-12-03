"use client";

import { useState } from "react";

/* Inscription à la lettre d'information, en bandeau au-dessus du pied de page sur tout le site.
   La page d'où vient l'inscription est transmise pour savoir d'où viennent les adresses. */
type Etat = "repos" | "envoi" | "ok" | "erreur";

export default function Newsletter() {
  const [etat, setEtat] = useState<Etat>("repos");
  const [message, setMessage] = useState("");

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEtat("envoi");
    try {
      const r = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: f.get("email"),
          prenom: f.get("prenom"),
          site: f.get("site"),
          page: window.location.pathname,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        setEtat("ok");
        return;
      }
      setMessage(j.erreur === "email" ? "Cette adresse e-mail ne semble pas valide." : "L'inscription n'a pas pu aboutir. Réessayez dans un instant.");
      setEtat("erreur");
    } catch {
      setMessage("L'inscription n'a pas pu aboutir. Réessayez dans un instant.");
      setEtat("erreur");
    }
  }

  return (
    <section className="newsletter" aria-labelledby="newsletter-titre">
      <div className="wrap newsletter__in">
        <div className="newsletter__texte">
          <h2 className="newsletter__titre" id="newsletter-titre">Les nouvelles du club</h2>
          <p>
            Offres, nouveaux cours, événements&nbsp;: recevez-les par e-mail. Désinscription en un clic dans chaque
            message.
          </p>
        </div>

        {etat === "ok" ? (
          <p className="newsletter__merci" role="status">
            C&apos;est noté, merci&nbsp;! Vous recevrez nos prochaines nouvelles par e-mail.
          </p>
        ) : (
          <form className="newsletter__form" onSubmit={envoyer} noValidate={false}>
            <div className="newsletter__champs">
              <label className="sr-only" htmlFor="nl-prenom">Prénom (facultatif)</label>
              <input id="nl-prenom" name="prenom" type="text" autoComplete="given-name" placeholder="Prénom" maxLength={60} />
              <label className="sr-only" htmlFor="nl-email">Adresse e-mail</label>
              <input id="nl-email" name="email" type="email" autoComplete="email" placeholder="Adresse e-mail" required />
              {/* Champ piège pour les robots, invisible et ignoré par les lecteurs d'écran */}
              <input className="newsletter__piege" name="site" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <button className="btn btn--solid newsletter__bouton" type="submit" disabled={etat === "envoi"}>
                {etat === "envoi" ? "Inscription…" : "Je m'inscris"}
              </button>
            </div>
            {etat === "erreur" && <p className="newsletter__erreur" role="alert">{message}</p>}
            <p className="newsletter__mention">
              Votre adresse sert uniquement à vous envoyer les nouvelles d&apos;Infini Mouv.{" "}
              <a href="/confidentialite#newsletter">Confidentialité</a>
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
