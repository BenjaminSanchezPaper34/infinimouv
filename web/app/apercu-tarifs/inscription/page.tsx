/* APERÇU POUR CYRIL (28/12/2026) : configurateur avec les nouveaux tarifs, NON VALIDÉ.
   La vraie page /inscription-en-ligne et lib/grille.ts ne sont pas modifiées. */
import type { Metadata } from "next";
import Motion from "@/components/Motion";
import NavFaithful from "@/components/NavFaithful";
import Footer from "@/components/Footer";
import { reserverAuxApercus } from "../garde";
import Configurateur from "./Configurateur";

export const metadata: Metadata = {
  title: "Aperçu : configurateur avec les nouveaux tarifs",
  description: "Page de travail, non publiée.",
  robots: { index: false, follow: false },
};

export default async function ApercuInscription({ searchParams }: { searchParams: Promise<{ duree?: string }> }) {
  await reserverAuxApercus();
  const { duree } = await searchParams;
  return (
    <div className="site" id="top">
      <Motion />
      <NavFaithful />
      <main>
        <section className="section section--soft sim-page" aria-labelledby="sim-title">
          <div className="wrap">
            <h1 className="h-section" id="sim-title" style={{ textAlign: "center" }}>
              <span className="grad">Inscrivez-vous en ligne</span>
            </h1>
            <p className="apercu-note" style={{ textAlign: "center" }}>
              Aperçu pour validation : ces tarifs ne sont pas en ligne.{" "}
              <a href="/apercu-tarifs">Revenir aux tarifs</a>
            </p>
            <p className="svc-intro sim-intro">
              Composez votre formule, et voyez ce que vous réglez aujourd&apos;hui puis chaque mois.
            </p>
            <Configurateur dureeInitiale={duree} />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
