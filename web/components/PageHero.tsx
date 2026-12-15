import Image from "next/image";

/* En-tête photo des pages intérieures (cours collectifs, tarifs, bons cadeaux) :
   bandeau plein écran sous la navigation, décoratif (le titre H1 suit juste dessous).
   Styles : .cours-hero dans globals.css. `position` règle le cadrage (object-position). */
export default function PageHero({ src, position }: { src: string; position?: string }) {
  return (
    <section className="cours-hero" aria-hidden="true">
      <Image src={src} alt="" fill priority sizes="100vw" className="cours-hero__img" style={position ? { objectPosition: position } : undefined} />
    </section>
  );
}
