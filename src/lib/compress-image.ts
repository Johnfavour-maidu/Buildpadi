/** Shrink a photo to at most 1600px on its longest side so it uploads fast on mobile data. Browser only. */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 600_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.8));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

/** Replace every image file in a FormData with a compressed copy. */
export async function compressFormPhotos(fd: FormData) {
  for (const [key, value] of [...fd.entries()]) {
    if (value instanceof File && value.size > 0 && value.type.startsWith("image/")) {
      fd.set(key, await compressImage(value));
    }
  }
  return fd;
}
