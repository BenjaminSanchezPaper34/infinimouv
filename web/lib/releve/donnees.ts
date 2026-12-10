/* Relevé mensuel des ventes en ligne : lecture des données Stripe.
   Demande de Benjamin du 10/12/2026 : chaque 1er du mois, Cyril reçoit un PDF des ventes du mois écoulé
   (bons cadeaux payés sur le site), sans rien exporter lui-même.

   Clé Stripe en LECTURE SEULE (clé restreinte), collée par Benjamin dans Vercel : STRIPE_RELEVE_KEY.
   Droits nécessaires (lecture) : Balance, Charges, Checkout Sessions, Payment Intents, Payouts. */

const API = "https://api.stripe.com/v1";
const TZ = "Europe/Paris";

export type Vente = {
  date: Date;
  recu: string; // numéro de reçu Stripe (ce que l'accueil tape dans la recherche)
  formule: string;
  beneficiaire: string;
  acheteur: string;
  ttc: number; // en centimes
  frais: number;
  rembourse: number; // montant remboursé (centimes), 0 si aucun
};

export type Remboursement = { date: Date; recu: string; montant: number; frais: number };
export type Virement = { date: Date; montant: number; statut: string };

export type Releve = {
  annee: number;
  mois: number; // 1 à 12
  ventes: Vente[];
  remboursements: Remboursement[];
  virements: Virement[];
  autresFrais: number; // frais Stripe hors ventes (ex. frais facturés à part)
};

/* Décalage horaire de Paris à une date donnée (en minutes), pour caler le mois sur l'heure locale. */
function decalageParis(d: Date): number {
  const nom = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "shortOffset" })
    .formatToParts(d)
    .find((p) => p.type === "timeZoneName")?.value ?? "GMT+1";
  const m = nom.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!m) return 60;
  const signe = m[1] === "-" ? -1 : 1;
  return signe * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

/* Début d'un mois à minuit heure de Paris, en secondes Unix. */
export function debutMois(annee: number, mois: number): number {
  const approx = new Date(Date.UTC(annee, mois - 1, 1, 0, 0, 0));
  const dec = decalageParis(approx);
  return Math.floor((approx.getTime() - dec * 60_000) / 1000);
}

/* Mois écoulé par rapport à « maintenant », en heure de Paris. */
export function moisPrecedent(maintenant = new Date()): { annee: number; mois: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).formatToParts(maintenant);
  const a = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  return m === 1 ? { annee: a - 1, mois: 12 } : { annee: a, mois: m - 1 };
}

/* Liste paginée d'un objet Stripe (toutes les pages). */
async function liste<T>(cle: string, chemin: string, params: Record<string, string>, extras: string[][] = []): Promise<T[]> {
  const tout: T[] = [];
  let apres: string | undefined;
  for (let page = 0; page < 50; page++) {
    const q = new URLSearchParams({ limit: "100", ...params });
    for (const [k, v] of extras) q.append(k, v);
    if (apres) q.set("starting_after", apres);
    const rep = await fetch(`${API}${chemin}?${q}`, { headers: { Authorization: `Bearer ${cle}` }, cache: "no-store" });
    if (!rep.ok) throw new Error(`Stripe ${chemin} : ${rep.status} ${await rep.text()}`);
    const corps = (await rep.json()) as { data: (T & { id: string })[]; has_more: boolean };
    tout.push(...corps.data);
    if (!corps.has_more || corps.data.length === 0) break;
    apres = corps.data[corps.data.length - 1].id;
  }
  return tout;
}

type SessionStripe = {
  id: string;
  payment_intent: string | null;
  customer_details?: { name?: string | null; email?: string | null } | null;
  custom_fields?: { label?: { custom?: string | null }; text?: { value?: string | null } | null }[];
  line_items?: { data: { description?: string | null }[] };
};

type TransactionStripe = {
  id: string;
  type: string;
  created: number;
  amount: number;
  fee: number;
  source:
    | string
    | {
        object: string;
        id: string;
        payment_intent?: string | null;
        receipt_number?: string | null;
        amount_refunded?: number;
        charge?: string | { receipt_number?: string | null } | null;
        billing_details?: { name?: string | null; email?: string | null };
      }
    | null;
};

type VirementStripe = { id: string; arrival_date: number; amount: number; status: string };

export async function lireReleve(cle: string, annee: number, mois: number): Promise<Releve> {
  const debut = debutMois(annee, mois);
  const fin = mois === 12 ? debutMois(annee + 1, 1) : debutMois(annee, mois + 1);
  const periode = { "created[gte]": String(debut), "created[lt]": String(fin) };

  // Sessions de paiement (liens de paiement des bons) : formule et bénéficiaire.
  // On remonte 40 jours avant le mois pour retrouver la session d'un remboursement tardif.
  const sessions = await liste<SessionStripe>(cle, "/checkout/sessions", {
    "created[gte]": String(debut - 40 * 86400),
    "created[lt]": String(fin),
    status: "complete",
    "expand[]": "data.line_items",
  });
  const parIntent = new Map<string, SessionStripe>();
  for (const s of sessions) if (s.payment_intent) parIntent.set(s.payment_intent, s);

  const transactions = await liste<TransactionStripe>(cle, "/balance_transactions", periode, [
    ["expand[]", "data.source"],
    ["expand[]", "data.source.charge"],
  ]);

  const ventes: Vente[] = [];
  const remboursements: Remboursement[] = [];
  let autresFrais = 0;

  for (const t of transactions) {
    const src = typeof t.source === "object" ? t.source : null;
    if ((t.type === "charge" || t.type === "payment") && src) {
      const session = src.payment_intent ? parIntent.get(src.payment_intent) : undefined;
      const champ = session?.custom_fields?.find((c) => c.text?.value);
      ventes.push({
        date: new Date(t.created * 1000),
        recu: src.receipt_number ?? src.id.slice(-8),
        formule: session?.line_items?.data[0]?.description ?? "Vente en ligne",
        beneficiaire: champ?.text?.value ?? "",
        acheteur: session?.customer_details?.name ?? src.billing_details?.name ?? "",
        ttc: t.amount,
        frais: t.fee,
        rembourse: src.amount_refunded ?? 0,
      });
    } else if ((t.type === "refund" || t.type === "payment_refund") && src) {
      const charge = typeof src.charge === "object" && src.charge ? src.charge : null;
      remboursements.push({
        date: new Date(t.created * 1000),
        recu: charge?.receipt_number ?? "",
        montant: -t.amount,
        frais: t.fee,
      });
    } else if (t.type === "stripe_fee" || t.type === "application_fee") {
      autresFrais += -t.amount;
    }
  }

  const virements = (
    await liste<VirementStripe>(cle, "/payouts", {
      "arrival_date[gte]": String(debut),
      "arrival_date[lt]": String(fin),
    })
  ).map((v) => ({ date: new Date(v.arrival_date * 1000), montant: v.amount, statut: v.status }));

  ventes.sort((a, b) => a.date.getTime() - b.date.getTime());
  remboursements.sort((a, b) => a.date.getTime() - b.date.getTime());
  virements.sort((a, b) => a.date.getTime() - b.date.getTime());
  return { annee, mois, ventes, remboursements, virements, autresFrais };
}
