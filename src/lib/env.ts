import { readFileSync } from "fs";
import path from "path";

/**
 * Environment guard.
 *
 * Some hosted sandboxes export a stale DATABASE_URL (e.g. a sqlite file:) in
 * the process environment, which would win over .env. This module re-reads
 * .env from the project root and repairs DATABASE_URL / DIRECT_URL when they
 * are missing or not a Postgres URL. On Vercel the real env vars are correct,
 * so this is a silent no-op there.
 */
let loaded = false;

function loadEnvFile() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = readFileSync(path.join(process.cwd(), ".env"), "utf8");
    for (const line of raw.split("\n")) {
      const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*"?([^"\r\n]*)"?\s*$/);
      if (!match) continue;
      const key = match[1];
      const value = match[2];
      const current = process.env[key];
      const invalid =
        current === undefined ||
        current === "" ||
        ((key === "DATABASE_URL" || key === "DIRECT_URL") &&
          !current.startsWith("postgresql://"));
      if (invalid) process.env[key] = value;
    }
  } catch {
    // No .env available (e.g. production build) — env vars must be set.
  }
}

loadEnvFile();

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export function getCloudinaryConfig() {
  return {
    cloudName: requireEnv("CLOUDINARY_CLOUD_NAME"),
    apiKey: requireEnv("CLOUDINARY_API_KEY"),
    apiSecret: requireEnv("CLOUDINARY_API_SECRET"),
  };
}
