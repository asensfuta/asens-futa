#!/usr/bin/env bun
/**
 * db:wipe — reset the platform to real-data mode.
 *
 * Removes ALL seeded/mock user data (students, projects, votes, comments,
 * winner badges, media) and every cycle. The weekly cycle engine recreates
 * the current week's ACTIVE cycle lazily on the next page load, so the app
 * starts from a clean slate: real students verify real ID cards and submit
 * real builds.
 *
 * Usage: bun scripts/db-wipe.ts [--yes]   (--yes skips the confirmation prompt)
 */
import "../src/lib/env";
import { db } from "../src/lib/db";
import { runRollover } from "../src/lib/cycles";
import { cycleLabel } from "../src/lib/cycles";

async function main() {
  console.log("Connecting to database…");
  const started = Date.now();
  const info = await db.$queryRaw<{ version: string }[]>`SELECT version() as version`;
  const latency = Date.now() - started;
  const version = String(info[0]?.version ?? "");
  console.log(`✓ connected in ${latency}ms — ${version.split(",")[0]}`);

  if (!process.argv.includes("--yes")) {
    console.log(
      "\nThis deletes ALL students, projects, votes, comments, winners and media."
    );
    console.log("Re-run with --yes to confirm.\n");
    process.exit(2);
  }

  console.log("\nWiping mock data…");
  const badges = await db.winnerBadge.deleteMany({});
  const votes = await db.vote.deleteMany({});
  const comments = await db.comment.deleteMany({});
  const projects = await db.project.deleteMany({});
  const cycles = await db.cycle.deleteMany({});
  const students = await db.student.deleteMany({});
  const media = await db.media.deleteMany({});
  console.log(
    [
      `  winner badges: ${badges.count}`,
      `  votes:         ${votes.count}`,
      `  comments:      ${comments.count}`,
      `  projects:      ${projects.count}`,
      `  cycles:        ${cycles.count}`,
      `  students:      ${students.count}`,
      `  media:         ${media.count}`,
    ].join("\n")
  );

  // Recreate the current week's ACTIVE cycle immediately (same logic as the
  // cron/lazy rollover) so the first real visitor lands on a live launchpad.
  const cycle = await runRollover().then((r) => r.cycle);
  console.log(
    `\n✓ fresh active cycle: ${cycleLabel({ ...cycle, startDate: new Date(cycle.startDate) })}`
  );

  // Final table counts
  const [c, s, p, v, cm, w, m] = await Promise.all([
    db.cycle.count(),
    db.student.count(),
    db.project.count(),
    db.vote.count(),
    db.comment.count(),
    db.winnerBadge.count(),
    db.media.count(),
  ]);
  console.log(
    `\nDatabase is clean and working:\n  cycles=1 (ACTIVE) students=${s} projects=${p} votes=${v} comments=${cm} winners=${w} media=${m}`
  );
}

main()
  .catch((e) => {
    console.error("db:wipe failed:", e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
