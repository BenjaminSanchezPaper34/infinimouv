import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Contrat papier du club (CGV de l'inscription en ligne) : consultable, jamais indexé. */
  async headers() {
    return [{ source: "/documents/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
  async redirects() {
    return [
      /* NB : la redirection www → apex n'est PAS ici. Elle est posée au niveau
         du domaine Vercel (308, chemin conservé), donc en amont de l'app :
         une règle `has: host` ici ne serait jamais atteinte. Voir la section
         « Piège Vercel » du PAPER34-SEO-KIT. */

      /* Anciennes URL du site Muse (encore dans l'index Google) */
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/services-equipements.html", destination: "/services-equipements", permanent: true },
      /* Ancienne boutique en ligne (/fr/catalog-1/…) : vers l'espace nutrition & boutique */
      { source: "/fr/:path*", destination: "/services-equipements", permanent: true },
      /* Ancien tunnel séparé : l'inscription se fait maintenant sur la page du simulateur */
      { source: "/inscription-en-ligne/adhesion", destination: "/inscription-en-ligne", permanent: false },

      /* Liens courts des mailings vers les paiements Stripe des bons cadeaux : les liens
         d'un mail restent sur le domaine d'envoi (meilleure délivrabilité). Temporaires
         (307) car les liens Stripe peuvent changer ; les paramètres utm suivent. */
      { source: "/offrir/1-mois", destination: "https://buy.stripe.com/28E00i20j3Pc4md1tedEs00", permanent: false },
      { source: "/offrir/3-mois", destination: "https://buy.stripe.com/eVqdR834n71og4Vgo8dEs01", permanent: false },
      { source: "/offrir/6-mois", destination: "https://buy.stripe.com/9B66oG0WfclI1a16NydEs02", permanent: false },
      { source: "/offrir/12-mois", destination: "https://buy.stripe.com/bJebJ0awPdpM2e50padEs03", permanent: false },
    ];
  },
};

export default nextConfig;
