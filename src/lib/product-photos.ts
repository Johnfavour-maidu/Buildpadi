import { photo } from "./photos";

/**
 * Stock photos shown when a supplier's listing has no photo of its own.
 * Photographers are credited on /photo-credits.
 */
export const CATEGORY_PHOTOS: Record<string, string | undefined> = {
  "cement-concrete": photo("cement_stack") ?? undefined,
  "blocks-bricks": photo("block_wall") ?? undefined,
  steel: photo("rebar_bundle") ?? undefined,
  "sand-granite": photo("sand_piles") ?? undefined,
  roofing: photo("roof_grey") ?? undefined,
  "tiles-finishes": photo("floor_tiles") ?? undefined,
  plumbing: photo("pvc_pile") ?? undefined,
  electrical: photo("cable_roll") ?? undefined,
  wood: photo("boards") ?? undefined,
  paint: photo("paint_lot") ?? undefined,
};
