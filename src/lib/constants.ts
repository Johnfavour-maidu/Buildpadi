export const CITIES = ["Lagos", "Abuja", "Port Harcourt", "Ibadan", "Enugu", "Kano"] as const;

export const TRADES: { slug: string; name: string }[] = [
  { slug: "architect", name: "Architect" },
  { slug: "structural-engineer", name: "Structural engineer" },
  { slug: "quantity-surveyor", name: "Quantity surveyor" },
  { slug: "builder", name: "Builder / contractor" },
  { slug: "electrician", name: "Electrician" },
  { slug: "plumber", name: "Plumber" },
  { slug: "tiler", name: "Tiler" },
  { slug: "mason", name: "Bricklayer / mason" },
  { slug: "carpenter", name: "Carpenter" },
  { slug: "welder", name: "Welder / iron bender" },
  { slug: "painter", name: "Painter" },
  { slug: "pop-installer", name: "POP installer" },
];

export const MATERIAL_CATEGORIES: { slug: string; name: string }[] = [
  { slug: "cement-concrete", name: "Cement & concrete" },
  { slug: "blocks-bricks", name: "Blocks & bricks" },
  { slug: "steel", name: "Iron rods & steel" },
  { slug: "sand-granite", name: "Sand & granite" },
  { slug: "roofing", name: "Roofing" },
  { slug: "tiles-finishes", name: "Tiles & finishes" },
  { slug: "plumbing", name: "Plumbing" },
  { slug: "electrical", name: "Electrical" },
  { slug: "wood", name: "Wood & boards" },
  { slug: "paint", name: "Paint" },
];

/** Materials followed weekly on the price tracker. */
export const TRACKED_MATERIALS: { key: string; name: string; unit: string }[] = [
  { key: "cement-50kg", name: "Cement (50kg bag)", unit: "bag" },
  { key: "rod-12mm", name: "Iron rod 12mm", unit: "length" },
  { key: "rod-16mm", name: "Iron rod 16mm", unit: "length" },
  { key: "block-9in", name: "9-inch sandcrete block", unit: "piece" },
  { key: "block-6in", name: "6-inch sandcrete block", unit: "piece" },
  { key: "sharp-sand", name: "Sharp sand (20 tons)", unit: "trip" },
  { key: "granite", name: "Granite (30 tons)", unit: "trip" },
  { key: "roofing-sheet", name: "Aluminium roofing sheet", unit: "m²" },
];

export function tradeName(slug: string) {
  return TRADES.find((t) => t.slug === slug)?.name ?? slug;
}

export function categoryName(slug: string) {
  return MATERIAL_CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

export function materialInfo(key: string) {
  return TRACKED_MATERIALS.find((m) => m.key === key);
}
