/**
 * Wrapper for `prisma db push` that repairs a polluted DATABASE_URL first
 * (see src/lib/env.ts). The sandbox exports a stale sqlite DATABASE_URL in
 * the process environment, which would otherwise win over .env.
 */
import "../src/lib/env";
import { spawnSync } from "child_process";

const args = process.argv.slice(2);
const result = spawnSync("bunx", ["prisma", "db", "push", ...args], {
  stdio: "inherit",
  env: process.env,
});
process.exit(result.status ?? 1);
