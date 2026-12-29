import library from "./photo-library.json";

/**
 * Photo library. Every photo comes from Unsplash (unsplash.com) and is free to use
 * under the Unsplash License. Photographers are credited on /photo-credits.
 * Format per entry: [photo id, Unsplash page slug, photographer].
 */
const RAW = library as unknown as Record<string, [string, string, string]>;

export type PhotoKey = keyof typeof RAW;

/** Image URL sized for the page. Unsplash crops and compresses on the fly. */
export function photo(key: string, w = 800, h?: number) {
  const p = RAW[key];
  if (!p) return null;
  return `https://images.unsplash.com/photo-${p[0]}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ""}&q=70`;
}

/** Turn a stored photo URL into a smaller or larger one. */
export function resizePhoto(url: string, w: number, h?: number) {
  if (!url.startsWith("https://images.unsplash.com/")) return url;
  const base = url.split("?")[0];
  return `${base}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ""}&q=70`;
}

export const PHOTO_CREDITS = Object.entries(RAW).map(([key, [id, slug, by]]) => ({
  key,
  by,
  page: `https://unsplash.com/photos/${slug}`,
  thumb: `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=240&h=160&q=60`,
}));
