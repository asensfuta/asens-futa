import { db } from "./db";
import {
  FEATURED_RUBRIC,
  WEEKLY_FEEDBACK_PROMPT_VERSION,
  generateWeeklyFeedback,
  isAiConfigured,
  judgeWeekDetailed,
  toBlindedJudgeInput,
  weightedScore,
  type JudgeCandidateInput,
  type JudgeResult,
} from "./ai";

/**
 * Weekly feedback orchestration.
 *
 * One report per project per cycle (DB unique constraint). Lifecycle:
 * PENDING → GENERATING → COMPLETED | FAILED. Rows are created after a
 * cycle archives (scores already known from the judging pass, or scored
 * on demand by the admin retry path), then generated with bounded
 * concurrency outside any transaction.
 *
 * Concurrency safety: generation is claimed with a guarded updateMany
 * (status flip + attempt increment are atomic), completion is guarded by
 * the same attempt number, and stale GENERATING rows are reclaimable by
 * admin retry. Duplicate rollover invocations therefore cannot produce
 * duplicate reports or duplicate provider calls for the same report.
 *
 * Authorization lives in `getWeeklyFeedbackForViewer` / `canViewFeedback`
 * — the single place that encodes "owner or directorate admin". Today a
 * project has exactly one builder (`Project.builderId`); a future
 * multi-builder relation would extend only this helper.
 */

export type FeedbackSummary = {
  attempted: number;
  completed: number;
  failed: number;
  skipped: number;
};

const GENERATION_CONCURRENCY = 2;
const GENERATION_DEADLINE_MS = 45_000;
const MAX_AUTO_RETRIES = 1;

const RUBRIC_SNAPSHOT = FEATURED_RUBRIC.map((d) => ({
  id: d.id,
  label: d.label,
  weight: d.weight,
}));

type EligibleProjectRow = {
  id: string;
  builderId: string;
  title: string;
  tagline: string;
  description: string;
  track: string | null;
  techStack: string[];
  demoUrl: string | null;
  repoUrl: string | null;
  thumbnailMediaId: string | null;
  screenshotIds: string[];
};

/**
 * Create PENDING report rows for every eligible project of a closed
 * cycle that does not have one yet. Scores (when supplied from the
 * judging pass) and evidence snapshots are stored immediately so the
 * report reflects the project as evaluated, even if it is edited later.
 * Idempotent via the unique constraint + skipDuplicates.
 */
export async function ensureWeeklyFeedbackReports(
  cycleId: string,
  judging: {
    evaluations: Map<string, JudgeResult>;
    featuredProjectId: string | null;
  } | null
): Promise<{ created: number }> {
  const projects = await db.project.findMany({
    where: { cycleId, approved: true, disqualified: false },
    select: {
      id: true,
      builderId: true,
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
  if (projects.length === 0) return { created: 0 };

  const existing = await db.weeklyFeedbackReport.findMany({
    where: { cycleId },
    select: { projectId: true },
  });
  const existingIds = new Set(existing.map((r) => r.projectId));

  const rows = projects
    .filter((p) => !existingIds.has(p.id))
    .map((p) => {
      const evaluation = judging?.evaluations.get(p.id) ?? null;
      return {
        projectId: p.id,
        cycleId,
        builderId: p.builderId,
        rubricScores: evaluation ? evaluation.scores : null,
        rubricTotal: evaluation ? evaluation.weightedScore : null,
        rubricSnapshot: RUBRIC_SNAPSHOT,
        evidence: toBlindedJudgeInput(p) as unknown as Record<string, unknown>,
      };
    });
  if (rows.length === 0) return { created: 0 };

  void judging?.featuredProjectId; // outcome flag is recomputed at generation
  const created = await db.weeklyFeedbackReport.createMany({
    data: rows,
    skipDuplicates: true,
  });
  return { created: created.count };
}

type ReportRow = {
  id: string;
  projectId: string;
  cycleId: string;
  builderId: string;
  status: string;
  attemptCount: number;
  rubricScores: unknown;
  rubricTotal: number | null;
  evidence: unknown;
};

async function loadEligibleProject(projectId: string): Promise<EligibleProjectRow | null> {
  return db.project.findUnique({
    where: { id: projectId, approved: true, disqualified: false },
    select: {
      id: true,
      builderId: true,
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
}

function asScores(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out: Record<string, number> = {};
  for (const dim of FEATURED_RUBRIC) {
    const v = (value as Record<string, unknown>)[dim.id];
    if (typeof v !== "number" || !Number.isFinite(v)) return null;
    out[dim.id] = v;
  }
  return out;
}

function asEvidence(value: unknown): JudgeCandidateInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const e = value as Record<string, unknown>;
  if (
    typeof e.id !== "string" ||
    typeof e.title !== "string" ||
    typeof e.tagline !== "string" ||
    typeof e.description !== "string" ||
    !(typeof e.track === "string" || e.track === null) ||
    !Array.isArray(e.techStack) ||
    typeof e.hasDemoLink !== "boolean" ||
    typeof e.hasRepoLink !== "boolean" ||
    typeof e.hasThumbnail !== "boolean" ||
    typeof e.hasScreenshots !== "boolean"
  ) {
    return null;
  }
  return e as unknown as JudgeCandidateInput;
}

/**
 * Atomically claim one report for generation. Only PENDING rows (or
 * FAILED rows when retrying) held by no live attempt can be claimed;
 * COMPLETED rows are terminal and never regenerated here.
 */
async function claimReport(
  reportId: string,
  opts: { retryFailed: boolean }
): Promise<{ attempt: number } | null> {
  const current = await db.weeklyFeedbackReport.findUnique({
    where: { id: reportId },
    select: { status: true, attemptCount: true },
  });
  if (!current) return null;
  const fromStatuses = opts.retryFailed ? ["PENDING", "FAILED"] : ["PENDING"];
  if (!fromStatuses.includes(current.status)) return null;

  const updated = await db.weeklyFeedbackReport.updateMany({
    where: { id: reportId, status: current.status as never, attemptCount: current.attemptCount },
    data: {
      status: "GENERATING",
      attemptCount: current.attemptCount + 1,
      lastErrorCode: null,
    },
  });
  if (updated.count === 0) return null;
  return { attempt: current.attemptCount + 1 };
}

async function failReport(
  reportId: string,
  attempt: number,
  errorCode: string
): Promise<void> {
  await db.weeklyFeedbackReport.updateMany({
    where: { id: reportId, status: "GENERATING", attemptCount: attempt },
    data: { status: "FAILED", lastErrorCode: errorCode },
  });
}

/**
 * Generate one claimed report end-to-end. Evidence comes from the stored
 * snapshot when present (post-archive edits cannot change it); scores
 * come from the stored judging result, recomputed (total) in code.
 * Transient provider/invalid-response failures get one immediate retry
 * inside the claim; persistent failures park as FAILED with a sanitized
 * error code — provider text never reaches the database or the UI.
 */
async function generateOneReport(
  report: ReportRow,
  attempt: number
): Promise<"completed" | "failed"> {
  const project = await loadEligibleProject(report.projectId);
  if (!project) {
    await failReport(report.id, attempt, "project_ineligible");
    return "failed";
  }

  const evidence =
    asEvidence(report.evidence) ?? toBlindedJudgeInput(project);
  const scores = asScores(report.rubricScores);

  // Admin-retry path for reports created without judging scores (e.g.
  // AI was off at rollover): score this single project now, blinded,
  // through the same judging entry point — never a separate rubric.
  let finalScores: Record<string, number>;
  let total: number;
  if (scores) {
    finalScores = scores;
    total = weightedScore(scores);
  } else {
    const detailed = await judgeWeekDetailed([evidence]);
    const evaluation = detailed?.evaluations.get(project.id);
    if (!evaluation) {
      await failReport(report.id, attempt, "ai_unconfigured");
      return "failed";
    }
    finalScores = evaluation.scores;
    total = evaluation.weightedScore;
  }

  const cycle = await db.cycle.findUnique({
    where: { id: report.cycleId },
    select: { featuredProjectId: true },
  });
  const isFeaturedPick = cycle?.featuredProjectId === project.id;

  let lastError = "provider_error";
  for (let tryNum = 0; tryNum <= MAX_AUTO_RETRIES; tryNum++) {
    const result = await generateWeeklyFeedback({
      evidence,
      scores: finalScores,
      weightedScore: total,
      isFeaturedPick,
    });
    if (result.ok) {
      const completed = await db.weeklyFeedbackReport.updateMany({
        where: { id: report.id, status: "GENERATING", attemptCount: attempt },
        data: {
          status: "COMPLETED",
          overallAssessment: result.narrative.overallAssessment,
          strengths: result.narrative.strengths,
          improvements: result.narrative.improvements,
          recommendations: result.narrative.recommendations,
          limitations: result.narrative.limitations,
          rubricScores: finalScores,
          rubricTotal: total,
          rubricSnapshot: RUBRIC_SNAPSHOT,
          evidence: evidence as unknown as Record<string, unknown>,
          model: result.model,
          promptVersion: WEEKLY_FEEDBACK_PROMPT_VERSION,
          lastErrorCode: null,
          generatedAt: new Date(),
        },
      });
      return completed.count > 0 ? "completed" : "failed";
    }
    lastError = result.error;
    if (result.error === "ai_unconfigured") break;
  }

  await failReport(report.id, attempt, lastError);
  return "failed";
}

/**
 * Generate all PENDING reports for a cycle with bounded concurrency and
 * an overall deadline (rollover routes cap at 60s). Reports not reached
 * before the deadline simply stay PENDING for a later admin retry.
 * Per-project failures are isolated and counted, never thrown.
 */
export async function generateWeeklyFeedbackForCycle(
  cycleId: string
): Promise<FeedbackSummary> {
  const summary: FeedbackSummary = { attempted: 0, completed: 0, failed: 0, skipped: 0 };
  if (!isAiConfigured()) return summary;

  const pending = await db.weeklyFeedbackReport.findMany({
    where: { cycleId, status: "PENDING" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      projectId: true,
      cycleId: true,
      builderId: true,
      status: true,
      attemptCount: true,
      rubricScores: true,
      rubricTotal: true,
      evidence: true,
    },
  });
  if (pending.length === 0) return summary;

  const deadline = Date.now() + GENERATION_DEADLINE_MS;
  let cursor = 0;

  async function worker() {
    while (cursor < pending.length) {
      if (Date.now() > deadline) return;
      const report = pending[cursor++];
      summary.attempted += 1;
      const claimed = await claimReport(report.id, { retryFailed: false });
      if (!claimed) {
        summary.skipped += 1;
        continue;
      }
      try {
        const outcome = await generateOneReport(report, claimed.attempt);
        if (outcome === "completed") summary.completed += 1;
        else summary.failed += 1;
      } catch (error) {
        console.error(
          "[feedback] generation failed:",
          error instanceof Error ? error.message : error
        );
        summary.failed += 1;
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(GENERATION_CONCURRENCY, pending.length) }, worker)
  );
  summary.skipped += Math.max(0, pending.length - summary.attempted);
  return summary;
}

/**
 * Admin-triggered retry for one report (FAILED, stale GENERATING, or
 * PENDING). Claims atomically, so concurrent retries cannot double-call
 * the provider for the same report. Returns a sanitized outcome only.
 */
export async function retryWeeklyFeedbackReport(
  projectId: string,
  cycleId: string
): Promise<{ ok: true } | { ok: false; error: "not_found" | "ai_unconfigured" | "failed" }> {
  const report = await db.weeklyFeedbackReport.findUnique({
    where: { projectId_cycleId: { projectId, cycleId } },
    select: {
      id: true,
      projectId: true,
      cycleId: true,
      builderId: true,
      status: true,
      attemptCount: true,
      rubricScores: true,
      rubricTotal: true,
      evidence: true,
      updatedAt: true,
    },
  });
  if (!report) return { ok: false, error: "not_found" };
  if (report.status === "COMPLETED") return { ok: true };
  if (!isAiConfigured()) return { ok: false, error: "ai_unconfigured" };

  // A GENERATING row younger than the claim lease belongs to a live
  // worker; older ones are considered abandoned and reclaimable.
  if (report.status === "GENERATING" && Date.now() - report.updatedAt.getTime() < 120_000) {
    return { ok: false, error: "failed" };
  }

  await db.weeklyFeedbackReport.updateMany({
    where: { id: report.id, status: report.status as never },
    data: { status: "PENDING" },
  });
  const claimed = await claimReport(report.id, { retryFailed: true });
  if (!claimed) return { ok: false, error: "failed" };

  try {
    const outcome = await generateOneReport(report, claimed.attempt);
    return outcome === "completed" ? { ok: true } : { ok: false, error: "failed" };
  } catch (error) {
    console.error(
      "[feedback] retry failed:",
      error instanceof Error ? error.message : error
    );
    return { ok: false, error: "failed" };
  }
}

// ── Authorized reads ────────────────────────────────────────────────

export function canViewFeedback(
  report: { builderId: string },
  viewer: { id: string; isAdmin: boolean } | null
): boolean {
  return Boolean(viewer && (viewer.isAdmin || viewer.id === report.builderId));
}

export type WeeklyFeedbackView = {
  status: "PENDING" | "GENERATING" | "COMPLETED" | "FAILED";
  overallAssessment: string | null;
  strengths: string[];
  improvements: string[];
  recommendations: string[];
  limitations: string[];
  rubricScores: Record<string, number> | null;
  rubricTotal: number | null;
  rubricSnapshot: Array<{ id: string; label: string; weight: number }> | null;
  generatedAt: Date | null;
};

/**
 * The ONLY read path for detailed feedback content. Returns null for
 * missing reports and for unauthorized viewers alike (existence-safe,
 * mirroring the unapproved-project 404 convention).
 */
export async function getWeeklyFeedbackForViewer(
  projectId: string,
  cycleId: string,
  viewer: { id: string; isAdmin: boolean } | null
): Promise<WeeklyFeedbackView | null> {
  if (!viewer) return null;
  const report = await db.weeklyFeedbackReport.findUnique({
    where: { projectId_cycleId: { projectId, cycleId } },
    select: {
      builderId: true,
      status: true,
      overallAssessment: true,
      strengths: true,
      improvements: true,
      recommendations: true,
      limitations: true,
      rubricScores: true,
      rubricTotal: true,
      rubricSnapshot: true,
      generatedAt: true,
    },
  });
  if (!report || !canViewFeedback(report, viewer)) return null;

  return {
    status: report.status,
    overallAssessment: report.overallAssessment,
    strengths: report.strengths,
    improvements: report.improvements,
    recommendations: report.recommendations,
    limitations: report.limitations,
    rubricScores: asScores(report.rubricScores),
    rubricTotal: report.rubricTotal,
    rubricSnapshot: Array.isArray(report.rubricSnapshot)
      ? (report.rubricSnapshot as WeeklyFeedbackView["rubricSnapshot"])
      : null,
    generatedAt: report.generatedAt,
  };
}
