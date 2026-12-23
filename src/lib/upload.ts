import "server-only";
import { put } from "@vercel/blob";

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** Upload an optional photo from a form. Returns the URL, null when no photo, or an error message. */
export async function uploadPhoto(
  file: FormDataEntryValue | null,
  folder: string,
): Promise<{ url: string | null; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return { url: null };
  if (!file.type.startsWith("image/")) return { url: null, error: "The photo must be an image" };
  if (file.size > MAX_PHOTO_BYTES) return { url: null, error: "Photo is too large (max 8 MB)" };
  if (!process.env.BLOB_READ_WRITE_TOKEN) return { url: null, error: "Photo storage isn't set up yet" };
  const ext = file.type.split("/")[1] ?? "jpg";
  const blob = await put(`${folder}/${Date.now()}.${ext}`, file, { access: "public", addRandomSuffix: true });
  return { url: blob.url };
}
