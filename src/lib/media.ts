import { db } from "./db";

/**
 * Media helpers. Images (avatars, thumbnails, screenshots) are stored as
 * bytes in Postgres — zero-cost and portable. To move to Cloudflare R2 or
 * Supabase Storage later, only these two functions need to change.
 */

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB after client-side compression
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function saveMedia(
  kind: "avatar" | "thumbnail" | "screenshot",
  mime: string,
  bytes: Buffer
): Promise<{ id: string } | { error: string }> {
  if (!ALLOWED_MIME.has(mime)) {
    return { error: "Unsupported image format. Use PNG, JPEG or WebP." };
  }
  if (bytes.byteLength > MAX_BYTES) {
    return { error: "Image is too large. Please use an image under 2 MB." };
  }
  const media = await db.media.create({
    data: { kind, mime, bytes },
    select: { id: true },
  });
  return media;
}

export async function getMediaBytes(id: string) {
  return await db.media.findUnique({
    where: { id },
    select: { mime: true, bytes: true },
  });
}

export function mediaUrl(id: string | null | undefined): string | null {
  return id ? `/api/media/${id}` : null;
}
