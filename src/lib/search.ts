/**
 * Forgiving search used across the site.
 * "bag of cement", "iron rods", "rebar 12", "zink sheet" or "plumber in ikeja" all find
 * the closest matches: filler words are ignored, common Nigerian building terms are
 * mapped to each other, and small typos are tolerated.
 */

const STOP = new Set([
  "a", "an", "the", "of", "for", "and", "or", "in", "on", "at", "to", "with", "near", "me", "my", "i", "need",
  "want", "buy", "price", "prices", "cost", "how", "much", "is", "per", "some", "good", "best", "cheap", "cheapest",
  "bag", "bags", "piece", "pieces", "pcs", "unit", "units", "set", "sets", "one", "please", "rent", "hire", "find",
  "who", "can", "someone", "person", "work", "services", "service",
]);

/** Words that mean the same thing on a building site. Each group is searched together. */
const SYNONYMS: string[][] = [
  ["cement", "portland", "dangote", "bua", "lafarge", "elephant", "supaset"],
  ["rod", "rods", "iron", "rebar", "rebars", "reinforcement", "steel", "y12", "y16", "y10", "y8", "y20", "y25"],
  ["block", "blocks", "sandcrete", "brick", "bricks", "blockwork"],
  ["sand", "sharp", "plaster", "filling"],
  ["granite", "chippings", "stone", "stones", "gravel", "aggregate", "hardcore"],
  ["roof", "roofing", "zinc", "zink", "aluminium", "aluminum", "longspan", "sheet", "sheets"],
  ["tile", "tiles", "tiling", "porcelain", "ceramic", "marble", "floor"],
  ["pipe", "pipes", "pvc", "ppr", "plumbing", "pipework"],
  ["tank", "tanks", "geepee", "reservoir", "storage"],
  ["toilet", "toilets", "wc", "closet"],
  ["basin", "sink", "washhand"],
  ["tap", "taps", "mixer", "faucet", "shower"],
  ["cable", "cables", "wire", "wires", "wiring"],
  ["breaker", "breakers", "mcb", "db", "distribution", "fuse"],
  ["socket", "sockets", "switch", "switches", "outlet"],
  ["bulb", "bulbs", "light", "lights", "led", "lighting"],
  ["solar", "panel", "panels", "pv", "inverter", "battery", "batteries"],
  ["plywood", "board", "boards", "marine", "chipboard", "timber", "wood", "plank", "planks"],
  ["door", "doors", "security"],
  ["window", "windows", "casement", "sliding"],
  ["paint", "paints", "emulsion", "gloss", "texcote", "textured", "primer", "putty", "skim"],
  ["pop", "ceiling", "ceilings", "gypsum", "plasterboard"],
  ["mixer", "mixing"],
  ["vibrator", "poker", "compactor", "roller", "rammer"],
  ["scaffold", "scaffolding", "props", "acrow", "ladder", "ladders"],
  ["generator", "gen", "genset", "kva", "power"],
  ["excavator", "digger", "backhoe", "bulldozer", "dozer", "loader", "payloader", "caterpillar", "cat", "jcb", "bobcat"],
  ["crane", "cranes", "forklift", "lift", "hoist"],
  ["pump", "pumps", "pumping", "dewatering", "borehole", "hose"],
  ["drill", "saw", "grinder", "welding", "welder", "tools", "tool"],
  // Professions
  ["architect", "architects", "design", "designer", "drawing", "drawings", "plan", "plans"],
  ["engineer", "structural", "civil", "coren"],
  ["surveyor", "qs", "quantity", "boq", "estimate", "costing"],
  ["builder", "builders", "contractor", "contractors", "construction", "constructor"],
  ["electrician", "electricians", "electrical", "electric", "wireman"],
  ["plumber", "plumbers"],
  ["tiler", "tilers"],
  ["mason", "masons", "bricklayer", "bricklayers", "blocklayer"],
  ["carpenter", "carpenters", "carpentry", "joiner", "furniture", "wardrobe", "kitchen", "cabinet"],
  ["welder", "welders", "fabricator", "fabrication", "gate", "gates", "railing", "bender"],
  ["painter", "painters", "painting", "decorator"],
  // Houses
  ["bungalow", "bungalows"],
  ["duplex", "duplexes", "storey", "upstairs"],
  ["flat", "flats", "apartment", "apartments"],
  ["villa", "mansion", "luxury"],
  ["bedroom", "bedrooms", "bed", "beds", "room", "rooms", "br", "bdr"],
];

const SYN_INDEX = new Map<string, number[]>();
SYNONYMS.forEach((group, i) => {
  for (const w of group) SYN_INDEX.set(w, [...(SYN_INDEX.get(w) ?? []), i]);
});

/** Numbers written as words, so "three bedroom" matches "3-bedroom". */
const NUMBER_WORDS: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
};

export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/²/g, "2")
    .replace(/(\d)\s*-?\s*(mm|kg|l|m|ft|inch|in|kva|hp|w|ton)\b/g, "$1$2")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text: string) {
  return normalize(text)
    .split(/[\s-]+/)
    .map((t) => NUMBER_WORDS[t] ?? t)
    .filter(Boolean);
}

/** Plural-insensitive stem: "blocks" → "block", "rods" → "rod". */
function stem(w: string) {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 3 && w.endsWith("es") && /(sh|ch|x|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

function editDistance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** The search words that matter, each with the related words that should also count. */
export function parseQuery(q: string) {
  const words = tokens(q).filter((t) => !STOP.has(t));
  return words.map((w) => {
    const s = stem(w);
    const related = new Set<string>([w, s]);
    for (const g of [...(SYN_INDEX.get(w) ?? []), ...(SYN_INDEX.get(s) ?? [])]) {
      for (const x of SYNONYMS[g]) related.add(stem(x));
    }
    return { word: s, related };
  });
}

/**
 * How well a record matches. 0 means no match.
 * `fields` are weighted: put the name first, then category/trade, then description.
 */
export function scoreText(query: ReturnType<typeof parseQuery>, fields: { text: string; weight: number }[]) {
  if (query.length === 0) return 1;
  const fieldTokens = fields.map((f) => ({ weight: f.weight, toks: tokens(f.text).map(stem) }));
  let total = 0;
  let matched = 0;
  for (const q of query) {
    let best = 0;
    for (const f of fieldTokens) {
      for (const t of f.toks) {
        let s = 0;
        if (t === q.word) s = 1;
        else if (q.related.has(t)) s = 0.8;
        else if (/^\d+$/.test(q.word) && t.startsWith(q.word) && /\D/.test(t[q.word.length] ?? "")) s = 0.9;
        else if (q.word.length >= 3 && t.startsWith(q.word)) s = 0.7;
        else if (q.word.length >= 5 && t.length >= 4 && editDistance(t, q.word) <= (q.word.length >= 7 ? 2 : 1)) s = 0.6;
        // Numbers must match exactly ("12" should not match "120").
        if (/^\d/.test(q.word) && t !== q.word && !(t.startsWith(q.word) && /\D/.test(t.slice(q.word.length, q.word.length + 1)))) {
          if (s > 0 && s < 1) s = 0;
        }
        best = Math.max(best, s * f.weight);
      }
    }
    if (best > 0) matched++;
    total += best;
  }
  // Most of the meaningful words must be found somewhere.
  const needed = query.length <= 2 ? query.length : Math.ceil(query.length * 0.6);
  if (matched < needed) return 0;
  return total / query.length;
}

/** Filter and sort a list by how well each item matches the query. */
export function searchList<T>(
  items: T[],
  q: string | undefined,
  fields: (item: T) => { text: string; weight: number }[],
  /** Extra points for an item, given the words typed (e.g. "bag" when the item is sold by the bag). */
  bonus?: (item: T, words: Set<string>) => number,
) {
  if (!q || !q.trim()) return items;
  const query = parseQuery(q);
  if (query.length === 0) return items;
  const words = new Set(tokens(q).map(stem));
  return items
    .map((item) => {
      const score = scoreText(query, fields(item));
      return { item, score: score > 0 && bonus ? score + bonus(item, words) : score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
}
