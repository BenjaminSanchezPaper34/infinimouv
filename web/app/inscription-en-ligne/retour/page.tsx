import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { after } from "next/server";
import Motion from "@/components/Motion";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";
import Bienvenue from "@/components/inscription/Bienvenue";
import { lireMembre, lireVente, modeDemo } from "@/lib/deciplus";
import { bienvenueApresPaiement } from "@/lib/emails/bienvenue-envoi";
import { lireJeton } from "@/lib/inscription-jeton";

/* ------------------------------------------------------------------
   PAGE DE RETOUR après le paiement CB (prestataire du club, lancé par
   POST /web-payments avec returnURL = cette page + ?j=<jeton signé>).

   Le swagger Deciplus ne documente AUCUN paramètre ajouté à l'adresse
   de retour. On ne croit donc jamais l'URL sur parole :
   - mode réel avec jeton valide : on interroge GET /carts/{cartId} ;
     vente finalisée = succès (et e-mail de bienvenue, idempotent) ;
     sinon on lit `statut` (echec, annule) à titre indicatif, et à
     défaut on affiche « paiement en cours de vérification » ;
   - démonstration (ou sans jeton) : paramètre `statut` = succes,
     echec ou annule, pour prévisualiser les trois écrans. En mode
     réel, « succes » sans jeton n'est pas cru (écran d'attente).

   Page non indexée, hors sitemap.
   ------------------------------------------------------------------ */

export const metadata: Metadata = {
  title: "Retour de paiement",
  robots: { index: false, follow: false },
};

type Etat = "succes" | "echec" | "annule" | "attente";

const lire = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Normalise le paramètre `statut` (et quelques synonymes courants). */
function statutDemande(brut: string): Etat | null {
  const s = brut.toLowerCase();
  if (["succes", "success", "ok", "accepte", "paye"].includes(s)) return "succes";
  if (["annule", "cancel", "cancelled", "canceled", "abandon"].includes(s)) return "annule";
  if (["echec", "error", "erreur", "refuse", "failed", "ko"].includes(s)) return "echec";
  return null;
}

export default async function RetourPaiement({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const demande = statutDemande(lire(p.statut));
  const jeton = lireJeton(lire(p.j));

  const h = await headers();
  const origine = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host") ?? "infini-mouv.fr"}`;

  let etat: Etat = "attente";
  let prenom = "vous";

  if (!modeDemo() && jeton) {
    try {
      const vente = await lireVente(jeton.cartId);
      if (vente?.finalisee) {
        etat = "succes";
        const membre = await lireMembre(jeton.membreId).catch(() => null);
        if (membre?.prenom) prenom = membre.prenom;
        // E-mail de bienvenue après l'affichage (même clé d'idempotence que le webhook).
        after(() => bienvenueApresPaiement(jeton, origine));
      } else if (demande === "echec" || demande === "annule") {
        etat = demande;
      }
    } catch {
      etat = "attente";
    }
  } else if (modeDemo()) {
    etat = demande ?? "attente";
  } else if (demande === "echec" || demande === "annule") {
    etat = demande;
  }

  return (
    <div className="site" id="top">
      <Motion />
      <NavFaithful />
      <main>
        <section className="section section--soft sim-page" aria-labelledby="retour-titre">
          <div className="wrap">
            {etat === "succes" ? (
              <>
                <h1 className="sr-only" id="retour-titre">Paiement accepté</h1>
                <div className="sim-fin">
                  <Bienvenue prenom={prenom} graine={jeton ? `panier-${jeton.cartId}` : "demo"} badge={jeton?.acces === "badge"} />
                </div>
              </>
            ) : (
              <Probleme etat={etat} />
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/* Écrans d'échec, d'annulation et d'attente. */
function Probleme({ etat }: { etat: Exclude<Etat, "succes"> }) {
  const textes = {
    echec: {
      titre: "Le paiement n'a pas abouti",
      corps: "Votre carte n'a pas été débitée. Cela arrive avec un plafond atteint, une validation bancaire expirée ou une faute de saisie.",
    },
    annule: {
      titre: "Paiement annulé",
      corps: "Vous avez quitté la page de paiement avant la fin : rien n'a été débité.",
    },
    attente: {
      titre: "Paiement en cours de vérification",
      corps: "Nous n'avons pas encore la confirmation de votre banque. Si le paiement est accepté, vous recevrez un e-mail de bienvenue dans les minutes qui viennent. Sinon, l'accueil vous recontactera.",
    },
  }[etat];

  return (
    <div className="retour">
      <h1 className="h-section retour__titre" id="retour-titre">
        <span className="grad">{textes.titre}</span>
      </h1>
      <div className="essentiel retour__carte">
        <p className="retour__texte">{textes.corps}</p>
        {etat !== "attente" && (
          <p className="retour__texte">
            Votre fiche a peut-être déjà été créée : si le site vous indique qu&apos;un dossier existe à votre nom,
            appelez l&apos;accueil, il finalisera votre inscription avec vous.
          </p>
        )}
        <div className="retour__actions">
          {etat !== "attente" && (
            <Link className="btn btn--solid" href="/inscription-en-ligne">Réessayer l&apos;inscription</Link>
          )}
          <a className={`btn ${etat === "attente" ? "btn--solid" : "btn--ghost"}`} href="tel:+33986673838">Appeler l&apos;accueil : 09 86 67 38 38</a>
        </div>
        <p className="retour__note">
          Accueil du lundi au vendredi de 9h30 à 12h et de 14h30 à 20h, le samedi de 9h30 à 12h.
        </p>
      </div>
    </div>
  );
}
