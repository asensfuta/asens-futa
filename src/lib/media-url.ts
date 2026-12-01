/**
 * Client-safe media URL builder.
 * Supports Cloudinary secure_urls (with automatic optimization) and legacy
 * `/api/media/[id]` Postgres-backed IDs.
 */
export function mediaUrl(
  idOrUrl: string | null | undefined,
  options?: { avatar?: boolean }
): string | null {
  if (!idOrUrl) return null;
  if (idOrUrl.startsWith("http://") || idOrUrl.startsWith("https://")) {
    if (idOrUrl.includes("res.cloudinary.com") && idOrUrl.includes("/image/upload/")) {
      const marker = "/image/upload/";
      const idx = idOrUrl.indexOf(marker);
      const after = idOrUrl.slice(idx + marker.length);
      // Skip if transformations are already present (e.g. f_auto or c_fill)
      if (/^(?:f_|q_|c_|g_|w_|h_)/.test(after)) {
        return idOrUrl;
      }
      const transform = options?.avatar ? "f_auto,q_auto,c_fill,g_face" : "f_auto,q_auto";
      return `${idOrUrl.slice(0, idx + marker.length)}${transform}/${after}`;
    }
    return idOrUrl;
  }
  return `/api/media/${idOrUrl}`;
}
