import { db } from "./db";
import {
  MIN_FEATURED_SCORE,
  judgeWeekDetailed,
  toBlindedJudgeInput,
  type DetailedJudgeResult,
  type JudgeResult,
} from "./ai";

/**
 * Judge one closed cycle's eligible projects and auto-publish the AI
 * Featured Pick at rollover (Monday 00:00 WAT — the moment the weekly
 * cron in vercel.json archives the cycle).
 *
 * Eligibility mirrors the public feed: approved and not disqualified.
 * Judging input is blinded via `toBlindedJudgeInput` (no builder identity,
 * votes, comments, or URLs).
 *
 * Idempotent by default: a cycle that already has a featured pick (in any
 * status, including RETRACTED) is never re-judged, so repeated/lazy
 * rollovers cannot replace a published or retracted pick. The publish
 * itself is guarded so concurrent writers cannot overwrite each other.
 * An explicit `force` is reserved for directorate repair actions.
 *
 * Fail-soft by contract (never throws): no eligible projects, AI
 * unavailable, a below-threshold winner, or any provider/DB error all
 * return `null`. Callers must invoke this *outside* any DB transaction —
 * the AI call is slow and external, and archiving/crowning must never
 * wait on or roll back with it.
 *
 * `featuredAt` is pinned to the cycle's `endDate` (Monday 00:00 WAT) so
 * the release reads exactly midnight even when rollover runs lazily on
 * that morning's first page load.
 *
 * Returns the full detailed judging result (winner + every candidate's
 * scores) so weekly feedback can reuse this single pass. Note the
 * below-threshold case: the pick is withheld, but evaluations still
 * return — feedback reports need each project's breakdown regardless.
 */
export async function judgeAndPublishFeaturedPick(
  cycle: {
    id: string;
    endDate: Date;
  },
  options: { force?: boolean } = {}
): Promise<DetailedJudgeResult | null> {
  try {
    const existing = await db.cycle.findUnique({
      where: { id: cycle.id },
      select: { featuredProjectId: true, featuredStatus: true },
    });
    if (!existing) return null;
    if (!options.force && (existing.featuredProjectId || existing.featuredStatus)) {
      return null;
    }

    const candidates = await db.project.findMany({
      where: { cycleId: cycle.id, approved: true, disqualified: false },
      select: {
        id: true,
        title: true,
        tagline: true,
        description: true,
        track: true,
        techStack: true,
        demoUrl: true,
        repoUrl: true,
        thumbnailMediaId: true,
        screenshotIds: true,
      },
    });
    if (candidates.length === 0) return null;

    const detailed = await judgeWeekDetailed(candidates.map(toBlindedJudgeInput));
    if (!detailed) return null;
    const result: JudgeResult = detailed.winner;

    if (result.weightedScore < MIN_FEATURED_SCORE) {
      console.error(
        `[ai] featured pick for cycle ${cycle.id} below threshold: ${result.weightedScore} < ${MIN_FEATURED_SCORE}`
      );
      return detailed;
    }

    const fresh = await db.cycle.findUnique({
      where: { id: cycle.id },
      select: { featuredProjectId: true, featuredStatus: true },
    });
    if (!fresh) return detailed;
    if (
      !options.force &&
      (fresh.featuredProjectId || fresh.featuredStatus)
    ) {
      return detailed;
    }

    await db.cycle.update({
      where: { id: cycle.id },
      data: {
        featuredProjectId: result.projectId,
        featuredReason: result.reason,
        featuredScores: result.scores,
        featuredScore: result.weightedScore,
        featuredStatus: "PUBLISHED",
        featuredAt: cycle.endDate,
      },
    });

    return detailed;
  } catch (error) {
    console.error(
      "[ai] judgeAndPublishFeaturedPick failed:",
      error instanceof Error ? error.message : error
    );
    return null;
  }
}
