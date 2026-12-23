import "server-only";
import { db, schema } from "./db";
import { CURRENCIES } from "./constants";

/** Indicative naira rates used to show amounts in a foreign currency. Admins update them on /admin. */
const FALLBACK: Record<string, number> = { USD: 1550, GBP: 1950, EUR: 1680, CAD: 1120 };

export async function getFxRates(): Promise<Record<string, { rate: number; updatedAt: Date | null }>> {
  const rows = await db().select().from(schema.fxRates);
  const out: Record<string, { rate: number; updatedAt: Date | null }> = {};
  for (const c of CURRENCIES) {
    const row = rows.find((r) => r.currency === c.code);
    out[c.code] = { rate: row?.nairaPerUnit ?? FALLBACK[c.code], updatedAt: row?.updatedAt ?? null };
  }
  return out;
}

export function formatForeign(naira: number, code: string, rate: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(naira / rate);
}
