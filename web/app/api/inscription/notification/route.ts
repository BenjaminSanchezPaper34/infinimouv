/* ------------------------------------------------------------------
   POST /api/inscription/notification : webhook du paiement CB.

   Ce que dit le swagger Deciplus (v2.0.0, relu le 10/12/2026) :
   - POST /web-payments prend `notificationURL`, « Url (webhook) appelée
     si l'utilisateur n'a pas été redirigé afin de notifier le résultat du
     paiement au partner ». Le FORMAT de cet appel (méthode, corps,
     en-têtes) et toute SIGNATURE ne sont PAS documentés.
   - POST /carts/payment-result valide un résultat de paiement :
     { cartId, isSuccess, dateTransaction, returnCode, returnMessage,
       transactionId, amount } obligatoires, useCredit facultatif ;
     réponse 200 { cartId, invoiceId, checkoutResult, ... }.
     Elle relève du droit « webpayment:external ».

   Faute de signature documentée, la sécurité repose sur NOTRE jeton
   signé `j` (lib/inscription-jeton.ts), ajouté à notificationURL lors de
   la création du paiement : sans jeton valide, on refuse (401).

   Déroulé (mode réel) :
     1. jeton valide -> panier et membre connus ;
     2. GET /carts/{cartId} : la vente est-elle déjà finalisée ?
     3. sinon, si l'appel porte un résultat de transaction complet,
        POST /carts/payment-result ;
     4. paiement confirmé -> e-mail de bienvenue (idempotent) ;
     5. réponse 200 { ok: true }. Erreur Deciplus -> 502 pour que
        l'émetteur réessaie.

   Mode démonstration : 200 sans rien faire.
   Journaux : identifiant de panier et statuts HTTP uniquement. JAMAIS le
   corps reçu (il peut contenir des données de carte ou de transaction).

   TODO DECIPLUS : faire confirmer par Lodecom (1) le format exact de
   l'appel de notification, (2) l'existence d'une signature ou d'un
   secret à vérifier, (3) si POST /carts/payment-result doit bien être
   appelée par le partenaire dans le parcours /web-payments, ou si
   Deciplus finalise seul la vente (auquel cas l'étape 3 ne se déclenche
   jamais : la vente est déjà finalisée à l'étape 2).
   ------------------------------------------------------------------ */

import { ErreurDeciplus, lireVente, modeDemo, validerPaiement, type ResultatTransaction } from "@/lib/deciplus";
import { bienvenueApresPaiement } from "@/lib/emails/bienvenue-envoi";
import { lireJeton } from "@/lib/inscription-jeton";

const json = (corps: unknown, statut = 200) => Response.json(corps, { status: statut, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (modeDemo()) return json({ ok: true, demo: true });

  const url = new URL(request.url);
  const jeton = lireJeton(url.searchParams.get("j"));
  if (!jeton) {
    console.warn("[notification] appel refusé : jeton absent ou invalide");
    return json({ ok: false }, 401);
  }

  const champs = await lireCorps(request, url);
  const transaction = resultatTransaction(champs, jeton.cartId);

  try {
    /* 2. État actuel de la vente chez Deciplus. */
    const vente = await lireVente(jeton.cartId);
    let paye = vente?.finalisee ?? false;

    /* 3. Pas encore finalisée : on transmet le résultat reçu, s'il est complet. */
    if (!paye && transaction) {
      const r = await validerPaiement(transaction);
      if (!r.ok) console.warn(`[notification] payment-result refusé pour le panier ${jeton.cartId} (${r.statut})`);
      if (r.ok && transaction.isSuccess) {
        paye = true;
      }
    }

    /* 4. Paiement confirmé : bienvenue (sans bloquer la réponse en cas d'échec d'envoi). */
    if (paye) {
      // Montant de l'e-mail : celui de la grille porté par le jeton (le swagger type
      // `payments[].amount` en entier sans préciser l'unité, on ne s'y fie pas).
      await bienvenueApresPaiement(jeton, url.origin);
    }

    console.info(`[notification] panier ${jeton.cartId} : ${paye ? "payé" : transaction ? (transaction.isSuccess ? "en attente" : "refusé") : "sans résultat"}`);
    return json({ ok: true });
  } catch (e) {
    console.error(`[notification] panier ${jeton.cartId} : erreur Deciplus (${e instanceof ErreurDeciplus ? `${e.route} ${e.statut}` : "inattendue"})`);
    return json({ ok: false }, 502);
  }
}

/* Certains prestataires ne savent appeler qu'en GET : on accepte les deux. */
export const GET = POST;

/* ---------- Lecture du corps (format non documenté) ---------- */

/** Lit les champs reçus, quel que soit le format : JSON, formulaire, ou paramètres d'URL. */
async function lireCorps(request: Request, url: URL): Promise<Record<string, unknown>> {
  const champs: Record<string, unknown> = {};
  url.searchParams.forEach((v, k) => {
    if (k !== "j") champs[k] = v;
  });
  if (request.method !== "POST") return champs;
  const type = request.headers.get("content-type") || "";
  try {
    if (type.includes("application/json")) {
      const o = await request.json();
      if (o && typeof o === "object") Object.assign(champs, o);
    } else if (type.includes("form")) {
      const f = await request.formData();
      f.forEach((v, k) => {
        if (typeof v === "string") champs[k] = v;
      });
    } else {
      const texte = await request.text();
      if (texte.trim().startsWith("{")) Object.assign(champs, JSON.parse(texte));
    }
  } catch {
    // Corps illisible : on s'appuie sur l'état de la vente chez Deciplus.
  }
  return champs;
}

/** Construit le résultat attendu par POST /carts/payment-result si tous les champs
    obligatoires sont présents. Le cartId vient TOUJOURS du jeton signé, jamais du corps. */
function resultatTransaction(c: Record<string, unknown>, cartId: number): ResultatTransaction | null {
  const txt = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
  const succes = c.isSuccess ?? c.success;
  const isSuccess = succes === true || succes === "true" || succes === "1" || succes === 1;
  const dateTransaction = txt(c.dateTransaction);
  const returnCode = txt(c.returnCode);
  const returnMessage = txt(c.returnMessage);
  const transactionId = txt(c.transactionId);
  const amount = Number(c.amount);
  if (succes === undefined || !dateTransaction || !returnCode || !transactionId || !Number.isFinite(amount)) return null;
  return { cartId, isSuccess, dateTransaction, returnCode, returnMessage: returnMessage.slice(0, 255), transactionId: transactionId.slice(0, 100), amount };
}
