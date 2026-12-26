import {
  CheckCircle,
  Clock,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react/ssr";
import type { WeeklyFeedbackView } from "@/lib/feedback";
import { FEATURED_RUBRIC, FEATURED_RUBRIC_TOTAL } from "@/lib/ai";
import { formatDate } from "@/lib/utils";

/**
 * Shared rubric breakdown bars, used by the public Featured rubric and
 * the private weekly feedback panel so the visual language (weights,
 * gold-first segment, per-dimension rows) stays identical.
 *
 * With `scores={null}` this renders the public rubric (labels, weights,
 * guidance) with no per-dimension values.
 */
export function RubricBreakdown({
  scores,
  snapshot,
}: {
  scores: Record<string, number> | null;
  snapshot: Array<{ id: string; label: string; weight: number }> | null;
}) {
  const dims = snapshot ?? FEATURED_RUBRIC;
  const scored = scores !== null && Object.keys(scores).length > 0;
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full" aria-hidden="true">
        {dims.map((dim) => (
          <div
            key={dim.id}
            className="h-full bg-foreground/70 first:bg-gold"
            style={{ width: `${(dim.weight / FEATURED_RUBRIC_TOTAL) * 100}%` }}
          />
        ))}
      </div>
      {scored ? (
        <ol className="mt-4 space-y-3">
          {dims.map((dim) => {
            const score = scores[dim.id];
            return (
              <li key={dim.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-muted-foreground">{dim.label}</span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {typeof score === "number" ? `${Math.round(score)}/100` : "—"}
                    <span className="text-subtle"> · {dim.weight}%</span>
                  </span>
                </div>
                <div
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`${dim.label}: ${typeof score === "number" ? `${Math.round(score)} out of 100` : "not scored"}`}
                >
                  <div
                    className="h-full rounded-full bg-gold"
                    style={{ width: `${Math.max(0, Math.min(100, score ?? 0))}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}

function FeedbackList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">{title}</h4>
      <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden="true" className="text-gold">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Private weekly feedback panel (owner/admin only — the caller must have
 * loaded the view through getWeeklyFeedbackForViewer). Renders nothing
 * for unauthorized viewers or missing reports; status copy distinguishes
 * pending/generating/failed without exposing internal error detail.
 */
export function WeeklyFeedbackPanel({
  feedback,
}: {
  feedback: WeeklyFeedbackView | null;
}) {
  if (!feedback) return null;

  if (feedback.status === "PENDING" || feedback.status === "GENERATING") {
    return (
      <section aria-label="Weekly feedback" className="glass mt-8 rounded-3xl p-5 sm:p-6">
        <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
          <Clock className="h-4 w-4" /> Weekly feedback
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Feedback for this week is being prepared. It will appear here once
          generation completes — usually shortly after the Monday 00:00 WAT
          rollover.
        </p>
      </section>
    );
  }

  if (feedback.status === "FAILED") {
    return (
      <section aria-label="Weekly feedback" className="glass mt-8 rounded-3xl p-5 sm:p-6">
        <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
          <WarningCircle className="h-4 w-4 text-amber-400" /> Weekly feedback
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Weekly feedback could not be generated for this project. An admin
          can retry it from the directorate console.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Weekly feedback" className="glass mt-8 rounded-3xl border-gold/20 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-gold">
          <Sparkle className="h-4 w-4" weight="fill" /> Weekly feedback
        </p>
        {feedback.generatedAt && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
            <CheckCircle className="h-3.5 w-3.5" />
            <span suppressHydrationWarning>{formatDate(feedback.generatedAt)}</span>
          </span>
        )}
      </div>

      <p className="mt-3 text-sm leading-relaxed text-foreground sm:text-[15px]">
        {feedback.overallAssessment}
      </p>

      <div className="mt-6">
        <h3 className="mb-3 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
          Rubric breakdown
          {feedback.rubricTotal !== null && (
            <span className="ml-2 text-gold">· {Math.round(feedback.rubricTotal)}/100</span>
          )}
        </h3>
        <RubricBreakdown scores={feedback.rubricScores} snapshot={feedback.rubricSnapshot} />
      </div>

      <div className="mt-6 grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
        <FeedbackList title="Strengths" items={feedback.strengths} />
        <FeedbackList title="Worth improving" items={feedback.improvements} />
        <FeedbackList title="Recommended next steps" items={feedback.recommendations} />
        <FeedbackList title="Evaluation limits" items={feedback.limitations} />
      </div>

      <p className="mt-5 text-[11px] leading-relaxed text-subtle">
        Generated from your project description and the published rubric —
        code, links, and runtime behaviour were not inspected.
      </p>
    </section>
  );
}

/** Admin retry button for a failed/pending weekly feedback report. */
export function adminFeedbackRetryHref(projectId: string, cycleId: string): string {
  return `/api/admin/projects/${projectId}/feedback/retry?cycle=${encodeURIComponent(cycleId)}`;
}
