import {
  ACHIEVEMENT_DEFINITION_MAP,
  ACHIEVEMENT_THRESHOLDS,
  type AchievementKey,
} from "./definitions";

/**
 * Pure achievement evaluation.
 *
 * `evaluateAchievements` takes normalized facts (already filtered to
 * eligible records by the persistence layer) and returns every achievement
 * the builder qualifies for, with the instant qualification was reached
 * and the metrics that proved it. It performs no I/O and mutates nothing,
 * which makes the rules exhaustively unit-testable and safe to use for
 * live triggers, historical backfill, and previews alike.
 *
 * Eligibility contract (enforced by callers when loading facts):
 * - Accepted projects: `approved && !disqualified` only.
 * - Featured picks: cycles whose pick is `PUBLISHED` at evaluation time.
 * - Comments: on approved, non-disqualified projects owned by others.
 * Self-interactions and unapproved projects can therefore never qualify.
 */

export type AchievementProjectFact = {
  id: string;
  cycleId: string;
  /** Cycle start instant; streaks require exact 7-day spacing. */
  cycleStartAt: Date;
  createdAt: Date;
};

export type AchievementFeaturedFact = {
  projectId: string;
  /** Pick release instant (cycle endDate at publish), if recorded. */
  featuredAt: Date | null;
  cycleEndAt: Date;
};

export type AchievementCommentFact = {
  /** Builder of the commented project (for distinct-builder counting). */
  projectBuilderId: string;
  body: string;
  createdAt: Date;
};

export type AchievementFacts = {
  studentId: string;
  /** Eligible projects, any order. */
  projects: AchievementProjectFact[];
  /** Published Featured Picks owned by this builder. */
  featuredPicks: AchievementFeaturedFact[];
  /** Comments by this builder on others' eligible projects. */
  comments: AchievementCommentFact[];
};

export type EarnedAchievement = {
  key: AchievementKey;
  title: string;
  description: string;
  definitionVersion: number;
  qualifiedAt: Date;
  metrics: Record<string, number>;
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const byTime = (a: Date, b: Date) => a.getTime() - b.getTime();

function earliestProjectInCycle(
  projects: AchievementProjectFact[],
  cycleId: string
): AchievementProjectFact | undefined {
  return projects
    .filter((p) => p.cycleId === cycleId)
    .sort((a, b) => byTime(a.createdAt, b.createdAt))[0];
}

export function evaluateAchievements(facts: AchievementFacts): EarnedAchievement[] {
  const earned: EarnedAchievement[] = [];
  const projects = [...facts.projects].sort((a, b) => byTime(a.createdAt, b.createdAt));
  const t = ACHIEVEMENT_THRESHOLDS;

  const award = (
    key: AchievementKey,
    qualifiedAt: Date,
    metrics: Record<string, number>
  ) => {
    const def = ACHIEVEMENT_DEFINITION_MAP[key];
    earned.push({
      key,
      title: def.title,
      description: def.description,
      definitionVersion: def.version,
      qualifiedAt,
      metrics,
    });
  };

  // ── First Launch / Serial Builder (project counts) ───────────────
  if (projects.length >= t.firstLaunchProjects) {
    award("first_launch", projects[0].createdAt, { projects: projects.length });
  }
  if (projects.length >= t.serialBuilderProjects) {
    award("serial_builder", projects[t.serialBuilderProjects - 1].createdAt, {
      projects: projects.length,
    });
  }

  // ── Distinct cycles (Consistent Builder) ─────────────────────────
  const cycleIds = [...new Set(projects.map((p) => p.cycleId))];
  if (cycleIds.length >= t.consistentBuilderCycles) {
    // Qualification instant = first eligible project in the cycle that
    // completes the set, in chronological first-participation order.
    const cyclesChronological = [...cycleIds].sort((a, b) => {
      const pa = earliestProjectInCycle(projects, a);
      const pb = earliestProjectInCycle(projects, b);
      return byTime(pa!.createdAt, pb!.createdAt);
    });
    const completing = earliestProjectInCycle(
      projects,
      cyclesChronological[t.consistentBuilderCycles - 1]
    )!;
    award("consistent_builder", completing.createdAt, {
      cycles: cycleIds.length,
      projects: projects.length,
    });
  }

  // ── Consecutive-cycle streak (Building Streak) ───────────────────
  // Distinct cycle starts, ascending; a run continues only when the next
  // cycle starts exactly 7 days after the previous one. Gaps (including
  // missing weeks in the data) break the run — matching how cycles are
  // actually created (Monday-to-Monday, never backfilled).
  const cycleStartById = new Map<string, number>();
  for (const p of projects) {
    if (!cycleStartById.has(p.cycleId)) cycleStartById.set(p.cycleId, p.cycleStartAt.getTime());
  }
  const starts = [...new Set(cycleStartById.values())].sort((a, b) => a - b);
  let run = 0;
  for (let i = 0; i < starts.length; i++) {
    run = i > 0 && starts[i] - starts[i - 1] === WEEK_MS ? run + 1 : 1;
    if (run >= t.buildingStreakCycles) {
      const completingStart = starts[i];
      const completing = projects
        .filter((p) => p.cycleStartAt.getTime() === completingStart)
        .sort((a, b) => byTime(a.createdAt, b.createdAt))[0];
      award("building_streak", completing.createdAt, {
        cycles: cycleIds.length,
        streakCycles: run,
        projects: projects.length,
      });
      break;
    }
  }

  // ── Featured Builder ─────────────────────────────────────────────
  if (facts.featuredPicks.length > 0) {
    const first = [...facts.featuredPicks].sort((a, b) =>
      byTime(a.featuredAt ?? a.cycleEndAt, b.featuredAt ?? b.cycleEndAt)
    )[0];
    award("featured_builder", first.featuredAt ?? first.cycleEndAt, {
      featuredPicks: facts.featuredPicks.length,
    });
  }

  // ── Community Contributor (distinct other builders) ──────────────
  // Counts distinct project owners the builder gave meaningful feedback
  // to — self-comments are excluded by the facts contract, and short
  // reactions below the length floor never advance the count.
  const meaningful = facts.comments
    .filter((c) => c.body.trim().length >= t.communityContributorMinCommentLength)
    .sort((a, b) => byTime(a.createdAt, b.createdAt));
  const seenBuilders = new Set<string>();
  let qualifiedAt: Date | null = null;
  for (const comment of meaningful) {
    if (seenBuilders.has(comment.projectBuilderId)) continue;
    seenBuilders.add(comment.projectBuilderId);
    if (seenBuilders.size >= t.communityContributorBuilders) {
      qualifiedAt = comment.createdAt;
      break;
    }
  }
  if (qualifiedAt) {
    award("community_contributor", qualifiedAt, {
      buildersHelped: seenBuilders.size,
      meaningfulComments: meaningful.length,
    });
  }

  return earned;
}
