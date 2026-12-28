import { headers } from "next/headers";
import { notFound } from "next/navigation";

/** Aperçu réservé à l'adresse Vercel : 404 sur le domaine du client. */
export async function reserverAuxApercus() {
  const hote = (await headers()).get("host") ?? "";
  if (!hote.endsWith(".vercel.app") && !hote.startsWith("localhost")) notFound();
}
