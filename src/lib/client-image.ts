/** Client-side image compression before upload (keeps Postgres storage lean). */
export async function compressImage(
  file: File,
  maxSize = 1280,
  quality = 0.85
): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (!blob) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export async function uploadImage(
  file: File,
  kind: "avatar" | "thumbnail" | "screenshot"
): Promise<{ id: string; url: string } | { error: string }> {
  const compressed = await compressImage(file, kind === "avatar" ? 512 : 1440);
  const form = new FormData();
  form.append("file", compressed);
  form.append("kind", kind);
  const res = await fetch("/api/media", { method: "POST", body: form });
  const data = await res.json();
  if (!res.ok) return { error: data.error ?? "Upload failed." };
  return { id: data.id, url: data.url };
}
