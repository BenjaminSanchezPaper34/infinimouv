/* ------------------------------------------------------------------
   Correspondance entre nos offres (lib/grille.ts) et les produits
   (« prestations ») configurés dans Deciplus pour Infini Mouv.

   TODO DECIPLUS : tous les identifiants valent null tant que la clé
   API n'est pas obtenue. Pour les remplir :
     1. poser les variables de .env.example ;
     2. appeler lireCatalogue() (lib/deciplus.ts), qui interroge
        GET /products?zoneId=... et GET /product-nodes?zoneId=... ;
     3. reporter ici le champ `id` de chaque produit vendable en ligne
        (enableForOnlineShop = true), en vérifiant que totalPrice et
        l'échéancier (scheduleCount, schedulePeriodType) collent à
        lib/grille.ts.
   Tant qu'un identifiant nécessaire manque, la route /api/inscription
   refuse la vente AVANT de créer quoi que ce soit chez Deciplus.
   ------------------------------------------------------------------ */

import type { AccesInscription, DossierInscription, DureeInscription, OptionInscription } from "./inscription-dossier";

type IdProduit = number | null;

export const CORRESPONDANCE: {
  /** Abonnement de base, un produit par durée d'engagement. */
  abonnements: Record<DureeInscription, IdProduit>;
  /** Variante « renouvellement » (adhérent qui reprend), si le club la distingue.
      Laisser null si c'est le même produit que l'abonnement de base. */
  abonnementsRenouvellement: Record<DureeInscription, IdProduit>;
  /** Options mensuelles. Si le club a un seul produit par option quelle que soit
      la durée, mettre le même id dans les trois cases. */
  options: Record<OptionInscription, Record<DureeInscription, IdProduit>>;
  /** Pack starter : la prestation existe côté club, 44,90 € TTC payés une fois. */
  packStarter: IdProduit;
  /** QR code ou badge : compris dans le pack starter. Ne renseigner que si le club
      a créé un produit distinct à 0 € pour tracer le choix (sinon laisser null). */
  acces: Record<AccesInscription, IdProduit>;
} = {
  abonnements: {
    "1m": null, // TODO DECIPLUS : abonnement 1 mois sans engagement, 39,90 €/mois
    "3m": null, // TODO DECIPLUS : abonnement engagement 3 mois, 34,90 €/mois
    "12m": null, // TODO DECIPLUS : abonnement engagement 12 mois, 27,90 €/mois
  },
  abonnementsRenouvellement: {
    "1m": null, // TODO DECIPLUS : à demander au club (existe-t-il une prestation de réinscription ?)
    "3m": null,
    "12m": null,
  },
  options: {
    yanga: { "1m": null, "3m": null, "12m": null }, // TODO DECIPLUS : Confort, 5 €/mois
    coaching: { "1m": null, "3m": null, "12m": null }, // TODO DECIPLUS : Confort, 5 €/mois
    cours: { "1m": null, "3m": null, "12m": null }, // TODO DECIPLUS : Confort, 5 €/mois
    expert: { "1m": null, "3m": null, "12m": null }, // TODO DECIPLUS : Premium, 15 €/mois
    nutrition: { "1m": null, "3m": null, "12m": null }, // TODO DECIPLUS : Premium, 15 €/mois
  },
  packStarter: null, // TODO DECIPLUS : prestation « Pack starter », 44,90 € (existe côté club, id à relever)
  acces: { qr: null, badge: null }, // Facultatif, voir ci-dessus
};

export type LignePanier = { productId: number; quantity: number };

/** Construit les lignes du panier Deciplus pour un dossier.
    Renvoie aussi la liste de ce qui manque dans la correspondance. */
export function lignesPanier(d: DossierInscription): { lignes: LignePanier[]; manquants: string[] } {
  const lignes: LignePanier[] = [];
  const manquants: string[] = [];
  const ajouter = (id: IdProduit, libelle: string, obligatoire = true) => {
    if (id) lignes.push({ productId: id, quantity: 1 });
    else if (obligatoire) manquants.push(libelle);
  };

  // Abonnement : variante renouvellement si elle existe, sinon abonnement de base.
  const reprise = d.renouvellement ? CORRESPONDANCE.abonnementsRenouvellement[d.duree] : null;
  ajouter(reprise ?? CORRESPONDANCE.abonnements[d.duree], `abonnement ${d.duree}`);
  for (const o of d.options) ajouter(CORRESPONDANCE.options[o][d.duree], `option ${o} (${d.duree})`);
  ajouter(CORRESPONDANCE.packStarter, "pack starter");
  ajouter(CORRESPONDANCE.acces[d.acces], `accès ${d.acces}`, false);

  return { lignes, manquants };
}
