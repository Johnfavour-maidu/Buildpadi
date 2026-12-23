/**
 * Rough quantity rules for a sandcrete-block building in Nigeria, per m² of floor area.
 * These are planning-stage rules of thumb, not a bill of quantities: a quantity surveyor
 * should confirm them against the real drawings.
 */
export type BuildingType = "bungalow" | "duplex";

type Rule = { key: string; label: string; perM2: Record<BuildingType, number>; basis: "floor" | "roof" };

export const QUANTITY_RULES: Rule[] = [
  { key: "block-9in", label: "9-inch blocks (external and load-bearing walls)", perM2: { bungalow: 13, duplex: 12 }, basis: "floor" },
  { key: "block-6in", label: "6-inch blocks (partition walls)", perM2: { bungalow: 9, duplex: 9 }, basis: "floor" },
  { key: "cement-50kg", label: "Cement, 50kg bags (blocks, concrete, plaster)", perM2: { bungalow: 3.2, duplex: 4.2 }, basis: "floor" },
  { key: "rod-12mm", label: "Iron rods 12mm (12m lengths)", perM2: { bungalow: 0.9, duplex: 2.0 }, basis: "floor" },
  { key: "rod-16mm", label: "Iron rods 16mm (12m lengths)", perM2: { bungalow: 0.3, duplex: 0.8 }, basis: "floor" },
  { key: "sharp-sand", label: "Sharp sand (20-ton trips)", perM2: { bungalow: 1 / 60, duplex: 1 / 55 }, basis: "floor" },
  { key: "granite", label: "Granite (30-ton trips)", perM2: { bungalow: 1 / 200, duplex: 1 / 90 }, basis: "floor" },
  { key: "roofing-sheet", label: "Aluminium roofing sheets (m²)", perM2: { bungalow: 1.3, duplex: 1.3 }, basis: "roof" },
];

export function estimate(
  type: BuildingType,
  floorAreaM2: number,
  prices: Record<string, number>,
  labourPct: number,
  contingencyPct: number,
) {
  // A duplex spreads its floor area over two storeys, so its roof covers half of it.
  const footprint = type === "duplex" ? floorAreaM2 / 2 : floorAreaM2;
  const lines = QUANTITY_RULES.map((r) => {
    const base = r.basis === "roof" ? footprint : floorAreaM2;
    const raw = base * r.perM2[type];
    const quantity = r.key.includes("sand") || r.key === "granite" ? Math.max(1, Math.ceil(raw)) : Math.ceil(raw);
    const unitPrice = prices[r.key] ?? 0;
    return { key: r.key, label: r.label, quantity, unitPrice, total: quantity * unitPrice };
  });
  const materials = lines.reduce((t, l) => t + l.total, 0);
  const labour = Math.round((materials * labourPct) / 100);
  const contingency = Math.round(((materials + labour) * contingencyPct) / 100);
  return { lines, materials, labour, contingency, total: materials + labour + contingency, missing: lines.filter((l) => !l.unitPrice).map((l) => l.label) };
}

/** Typical floor areas to help people who don't know their size yet. */
export const TYPICAL_SIZES: { label: string; type: BuildingType; area: number }[] = [
  { label: "2-bedroom bungalow", type: "bungalow", area: 90 },
  { label: "3-bedroom bungalow", type: "bungalow", area: 130 },
  { label: "4-bedroom bungalow", type: "bungalow", area: 170 },
  { label: "4-bedroom duplex", type: "duplex", area: 280 },
  { label: "5-bedroom duplex", type: "duplex", area: 350 },
];
