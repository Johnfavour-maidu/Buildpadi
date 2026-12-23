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

/* ---------- Phase 2 ---------- */

export const EQUIPMENT_CATEGORIES: { slug: string; name: string }[] = [
  { slug: "concrete-mixer", name: "Concrete mixers" },
  { slug: "vibrator-compactor", name: "Vibrators & compactors" },
  { slug: "scaffolding", name: "Scaffolding & props" },
  { slug: "tile-tools", name: "Tile cutters & tools" },
  { slug: "generator", name: "Generators" },
  { slug: "excavator", name: "Excavators & loaders" },
  { slug: "crane", name: "Cranes & lifting" },
  { slug: "pump", name: "Water pumps" },
  { slug: "power-tools", name: "Power tools" },
];

export function equipmentCategoryName(slug: string) {
  return EQUIPMENT_CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

export type ServiceType = "land_check" | "quality_test" | "cleanup" | "truck" | "site_inspection";

export const SERVICES: Record<
  ServiceType,
  { slug: string; name: string; short: string; intro: string; detailsPrompt: string }
> = {
  land_check: {
    slug: "land-check",
    name: "Land & document checks",
    short: "Confirm the land is genuine and your approvals are in order before you build.",
    intro:
      "Our partner lawyers and surveyors check the land registry, survey plan and building approval, then send you a written report. This protects you from land disputes, fake titles and demolition.",
    detailsPrompt: "Plot size, title type (C of O, Governor's consent, etc.), seller's name, anything you've been told about the land",
  },
  quality_test: {
    slug: "quality-testing",
    name: "Material quality testing",
    short: "Send blocks, rods or concrete samples to a lab before they go into your building.",
    intro:
      "Weak blocks and under-sized rods are a major cause of building collapse. We collect samples from your site or supplier, test them at a partner lab and send you the results. Products that pass get a \u201ctested\u201d badge on Buildpadi.",
    detailsPrompt: "Which materials (e.g. 9-inch blocks, 12mm rods, concrete cubes), how many samples, where they are",
  },
  cleanup: {
    slug: "cleanup",
    name: "Cleanup & waste disposal",
    short: "Post-construction cleaning, rubble removal and responsible disposal.",
    intro:
      "Book licensed cleaning and waste companies to clean your finished building and take rubble away properly. Anything still usable can go to \u201cSell leftovers\u201d first.",
    detailsPrompt: "Size of the building, what needs clearing (rubble, cement bags, packaging), whether you need a skip",
  },
  truck: {
    slug: "trucks",
    name: "Delivery trucks",
    short: "Book a tipper or truck to move materials to site or carry rubble away.",
    intro:
      "Tell us what you're moving and where, and we'll match you with a truck. You see the price before you pay, and payment is held until the job is done.",
    detailsPrompt: "What you're moving and roughly how much (e.g. 20 tons of sand, 500 blocks)",
  },
  site_inspection: {
    slug: "site-inspection",
    name: "Independent site inspection",
    short: "An independent inspector visits your site and reports back with photos and video.",
    intro:
      "An inspector who doesn't work for your builder visits the site, checks progress against your plan and sends you a report with photos and a video walkthrough. Ideal if you're building from abroad.",
    detailsPrompt: "What you want checked (e.g. progress against the plan, rod spacing before casting, quality of blockwork)",
  },
};

export function serviceBySlug(slug: string) {
  const entry = Object.entries(SERVICES).find(([, v]) => v.slug === slug);
  return entry ? { type: entry[0] as ServiceType, ...entry[1] } : null;
}

export const TRUCK_TYPES = ["Tipper (20–30 tons)", "Flatbed truck", "Mini truck / pickup", "Water tanker"];

export const CURRENCIES: { code: string; name: string; symbol: string }[] = [
  { code: "USD", name: "US dollar", symbol: "$" },
  { code: "GBP", name: "British pound", symbol: "£" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "CAD", name: "Canadian dollar", symbol: "C$" },
];

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export const INCOME_BANDS = ["Below ₦200,000", "₦200,000 – ₦500,000", "₦500,000 – ₦1,000,000", "₦1,000,000 – ₦3,000,000", "Above ₦3,000,000"];

export const EXPENSE_CATEGORIES = ["Materials", "Labour", "Equipment", "Transport", "Fees & approvals", "Other"];

export const RECORD_KINDS: { slug: string; name: string }[] = [
  { slug: "drawing", name: "Drawings & plans" },
  { slug: "certificate", name: "Approvals & certificates" },
  { slug: "warranty", name: "Warranties" },
  { slug: "manual", name: "Manuals" },
  { slug: "receipt", name: "Receipts" },
  { slug: "contact", name: "Who did what" },
  { slug: "other", name: "Other" },
];

/** Common upkeep jobs for a Nigerian home, suggested when a project is handed over. */
export const MAINTENANCE_SUGGESTIONS: { title: string; everyMonths: number; trade: string }[] = [
  { title: "Clean and disinfect the water tank", everyMonths: 6, trade: "plumber" },
  { title: "Check roof and gutters after the rainy season", everyMonths: 12, trade: "builder" },
  { title: "Service the generator / inverter batteries", everyMonths: 3, trade: "electrician" },
  { title: "Check wiring, sockets and the distribution board", everyMonths: 24, trade: "electrician" },
  { title: "Empty and inspect the septic tank", everyMonths: 24, trade: "plumber" },
  { title: "Repaint exterior walls", everyMonths: 60, trade: "painter" },
  { title: "Treat wood against termites", everyMonths: 24, trade: "carpenter" },
];
