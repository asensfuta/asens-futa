import { db } from "./db";
import { generateExplainer } from "./ai";

/**
 * Ensure a project has an AI explainer, generating and storing one when
 * missing. Returns the stored summary, or `null` when AI is unavailable.
 *
 * Idempotent: an existing `aiSummary` is returned as-is (callers clear it
 * on edit so stale summaries regenerate). Fail-soft by contract — this
 * must never throw into approval/submission/edit flows; the caller awaits
 * it (bounded by the AI client's timeout) so a stored summary is durable
 * before the response returns.
 */
export async function ensureProjectExplainer(projectId: string): Promise<string | null> {
  try {
    const project = await db.project.findUnique({
      where: { id: projectId },
      select: {
        id: true,
        title: true,
        tagline: true,
        description: true,
        techStack: true,
        track: true,
        aiSummary: true,
      },
    });
    if (!project) return null;
    if (project.aiSummary) return project.aiSummary;

    const summary = await generateExplainer({
      title: project.title,
      tagline: project.tagline,
      description: project.description,
      techStack: project.techStack,
      track: project.track,
    });
    if (!summary) return null;

    await db.project.update({
      where: { id: project.id },
      data: { aiSummary: summary, aiSummaryAt: new Date() },
    });
    return summary;
  } catch (error) {
    console.error(
      "[ai] ensureProjectExplainer failed:",
      error instanceof Error ? error.message : error
    );
    return null;
  }
}

export type ExplainerBackfillResult = {
  attempted: number;
  generated: number;
  failed: number;
  remaining: number;
};

/**
 * Generate explainers for a bounded oldest-first batch of approved,
 * non-disqualified projects that do not have one yet. Sequential calls
 * keep provider load predictable; each project is independently
 * fail-soft so one provider error does not stop the batch.
 */
export async function backfillProjectExplainers(limit = 10): Promise<ExplainerBackfillResult> {
  const safeLimit = Math.max(1, Math.min(25, Math.floor(limit) || 10));
  const candidates = await db.project.findMany({
    where: {
      approved: true,
      disqualified: false,
      aiSummary: null,
    },
    orderBy: { createdAt: "asc" },
    select: { id: true },
    take: safeLimit,
  });

  let generated = 0;
  let failed = 0;
  for (const candidate of candidates) {
    const summary = await ensureProjectExplainer(candidate.id);
    if (summary) generated += 1;
    else failed += 1;
  }

  const remaining = await db.project.count({
    where: {
      approved: true,
      disqualified: false,
      aiSummary: null,
    },
  });

  return {
    attempted: candidates.length,
    generated,
    failed,
    remaining,
  };
}
