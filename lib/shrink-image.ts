/**
 * Browser only. Re-encodes an image at most `maxSide` pixels on its longest
 * side, as WebP (JPEG where WebP isn't supported). Also drops metadata such
 * as the location a photo was taken.
 */
export async function shrinkImage(file: File, maxSide = 1600): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85))
  const blob = (await encode("image/webp")) ?? (await encode("image/jpeg"))
  if (!blob) throw new Error("Couldn't read that image.")
  const ext = blob.type === "image/webp" ? "webp" : "jpg"
  return new File([blob], `proof.${ext}`, { type: blob.type })
}
