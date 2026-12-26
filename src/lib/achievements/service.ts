import { db } from "../db";
import { evaluateAchievements, type AchievementFacts } from "./evaluate";
import type { EarnedAchievement } from "./evaluate";

/**
 * Achievement persistence: load a student's eligible facts from the
 * database, run the pure evaluator, and insert any newly earned awards.
 *
 * Duplicate safety is structural, not procedural: `BuilderAchievement`
 * has a unique constraint on (studentId, achievementKey), and inserts use
 * `createMany({ skipDuplicates: true })`, so concurrent triggers (cron +
 * lazy rollover + approval requests racing) can never double-award.
 * Awards are insert-only — this service never updates or deletes them,
 * which is what makes historical qualification survive later moderation
 * changes to the underlying projects.
 *
 * Every entry point is fail-soft (`tryEvaluateAndAward*` variants swallow
 * errors after logging) because achievements are recognition layered on
 * top of core flows: approval, commenting, and rollover must never fail
 * because an award insert did.
 */

/** Load the evaluator facts for one student (eligibility enforced here). */
export async function loadAchievementFacts(studentId: string): Promise<AchievementFacts> {
  const [projects, featuredCycles, comments] = await Promise.all([
    db.project.findMany({
      where: { builderId: studentId, approved: true, disqualified: false },
      select: {
        id: true,
        cycleId: true,
        createdAt: true,
        cycle: { select: { startDate: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    db.cycle.findMany({
      where: {
        featuredStatus: "PUBLISHED",
        featuredProject: { builderId: studentId, approved: true, disqualified: false },
      },
      select: {
        featuredProjectId: true,
        featuredAt: true,
        endDate: true,
      },
      orderBy: { endDate: "asc" },
    }),
    db.comment.findMany({
      where: {
        studentId,
        project: { builderId: { not: studentId }, approved: true, disqualified: false },
      },
      select: {
        body: true,
        createdAt: true,
        project: { select: { builderId: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return {
    studentId,
    projects: projects.map((p) => ({
      id: p.id,
      cycleId: p.cycleId,
      cycleStartAt: p.cycle.startDate,
      createdAt: p.createdAt,
    })),
    featuredPicks: featuredCycles.map((c) => ({
      projectId: c.featuredProjectId!,
      featuredAt: c.featuredAt,
      cycleEndAt: c.endDate,
    })),
    comments: comments.map((c) => ({
      projectBuilderId: c.project.builderId,
      body: c.body,
      createdAt: c.createdAt,
    })),
  };
}

export type AwardEvaluationResult = {
  /** Achievements newly inserted by this call. */
  awarded: EarnedAchievement[];
  /** Achievements the student qualifies for, whether new or already held. */
  qualified: EarnedAchievement[];
};

/**
 * Evaluate one student and persist any missing awards. Throws on DB
 * errors — callers in request paths should use tryEvaluateAndAward.
 */
export async function evaluateAndAwardForStudent(
  studentId: string
): Promise<AwardEvaluationResult> {
  const facts = await loadAchievementFacts(studentId);
  const qualified = evaluateAchievements(facts);

  const existing = await db.builderAchievement.findMany({
    where: { studentId },
    select: { achievementKey: true },
  });
  const held = new Set(existing.map((a) => a.achievementKey));
  const missing = qualified.filter((a) => !held.has(a.key));

  if (missing.length > 0) {
    // Context links: attach the featured project/cycle when the award is
    // featured_builder; project-count awards link to the qualifying
    // project (the one created at qualifiedAt) when identifiable.
    const data = missing.map((a) => {
      let projectId: string | null = null;
      let cycleId: string | null = null;
      if (a.key === "featured_builder") {
        const pick = facts.featuredPicks.find(
          (f) => (f.featuredAt ?? f.cycleEndAt).getTime() === a.qualifiedAt.getTime()
        );
        projectId = pick?.projectId ?? null;
      } else {
        const p = facts.projects.find(
          (proj) => proj.createdAt.getTime() === a.qualifiedAt.getTime()
        );
        projectId = p?.id ?? null;
        cycleId = p?.cycleId ?? null;
      }
      return {
        studentId,
        achievementKey: a.key,
        title: a.title,
        description: a.description,
        definitionVersion: a.definitionVersion,
        qualifiedAt: a.qualifiedAt,
        metrics: a.metrics,
        projectId,
        cycleId,
      };
    });
    await db.builderAchievement.createMany({ data, skipDuplicates: true });
  }

  return { awarded: missing, qualified };
}

/** Fail-soft wrapper for request/rollover paths. Never throws. */
export async function tryEvaluateAndAwardForStudent(
  studentId: string
): Promise<AwardEvaluationResult | null> {
  try {
    return await evaluateAndAwardForStudent(studentId);
  } catch (error) {
    console.error(
      "[achievements] evaluation failed:",
      error instanceof Error ? error.message : error
    );
    return null;
  }
}

/**
 * Evaluate every distinct builder who participated in a cycle (eligible
 * projects) plus the Featured Pick owner, if any. Used by rollover after
 * a cycle closes. Fail-soft per student: one bad record never stops the
 * rest, and a failure here never blocks archiving/judging.
 */
export async function evaluateAchievementsForCycle(cycleId: string): Promise<{
  studentsEvaluated: number;
  awardsGranted: number;
}> {
  const [participants, featured] = await Promise.all([
    db.project.findMany({
      where: { cycleId, approved: true, disqualified: false },
      select: { builderId: true },
      distinct: ["builderId"],
    }),
    db.cycle.findUnique({
      where: { id: cycleId },
      select: {
        featuredStatus: true,
        featuredProject: { select: { builderId: true } },
      },
    }),
  ]);

  const ids = new Set(participants.map((p) => p.builderId));
  if (featured?.featuredStatus === "PUBLISHED" && featured.featuredProject) {
    ids.add(featured.featuredProject.builderId);
  }

  let awardsGranted = 0;
  for (const studentId of ids) {
    const result = await tryEvaluateAndAwardForStudent(studentId);
    if (result) awardsGranted += result.awarded.length;
  }
  return { studentsEvaluated: ids.size, awardsGranted };
}

/**
 * Historical backfill: evaluate every student against current records.
 * Safe to re-run — already-held awards are skipped by the unique
 * constraint, and evaluation is deterministic, so a second run grants
 * nothing new unless records changed in between.
 */
export async function backfillAllAchievements(): Promise<{
  studentsEvaluated: number;
  awardsGranted: number;
}> {
  const students = await db.student.findMany({ select: { id: true } });
  let awardsGranted = 0;
  for (const s of students) {
    const result = await tryEvaluateAndAwardForStudent(s.id);
    if (result) awardsGranted += result.awarded.length;
  }
  return { studentsEvaluated: students.length, awardsGranted };
}
