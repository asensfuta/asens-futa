import { createHash } from "crypto";
import { db } from "./db";
import { getCloudinaryConfig } from "./env";
import { mediaUrl } from "./media-url";

export { mediaUrl };

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB after client-side compression
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

const FOLDER_BY_KIND = {
  avatar: "asens/avatars",
  thumbnail: "asens/thumbnails",
  screenshot: "asens/screenshots",
} as const;

/**
 * Upload an image to Cloudinary and return its `secure_url` (stored as `id`
 * for seamless compatibility with existing media fields).
 */
export async function saveMedia(
  kind: "avatar" | "thumbnail" | "screenshot",
  mime: string,
  bytes: Buffer
): Promise<{ id: string; url: string } | { error: string }> {
  if (!ALLOWED_MIME.has(mime)) {
    return { error: "Unsupported image format. Use PNG, JPEG or WebP." };
  }
  if (bytes.byteLength > MAX_BYTES) {
    return { error: "Image is too large. Please use an image under 2 MB." };
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const folder = FOLDER_BY_KIND[kind];
  const timestamp = Math.floor(Date.now() / 1000).toString();

  // Cloudinary signature: SHA-1 of sorted params + apiSecret
  const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(toSign).digest("hex");

  const dataUri = `data:${mime};base64,${bytes.toString("base64")}`;
  const form = new FormData();
  form.append("file", dataUri);
  form.append("api_key", apiKey);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: "POST", body: form }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[cloudinary] upload failed:", res.status, errText);
    return { error: "Cloud image upload failed. Please try again." };
  }

  const json = (await res.json()) as { secure_url?: string };
  if (!json.secure_url) {
    return { error: "Cloud image upload did not return a URL." };
  }

  const optimized = mediaUrl(json.secure_url, { avatar: kind === "avatar" }) ?? json.secure_url;
  return { id: json.secure_url, url: optimized };
}

/** Legacy Postgres byte lookup for backward compatibility with `/api/media/[id]`. */
export async function getMediaBytes(id: string) {
  return await db.media.findUnique({
    where: { id },
    select: { mime: true, bytes: true },
  });
}

/** Verify that a media reference is either a valid Cloudinary URL or a legacy Postgres Media ID. */
export async function isValidMediaRef(idOrUrl: string): Promise<boolean> {
  if (idOrUrl.startsWith("https://res.cloudinary.com/")) {
    return true;
  }
  const media = await db.media.findUnique({
    where: { id: idOrUrl },
    select: { id: true },
  });
  return Boolean(media);
}
