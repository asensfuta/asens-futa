import Link from "next/link";
import { ArrowUpRight, CheckCircle, Clock, Sparkle, WarningCircle } from "@phosphor-icons/react/ssr";
import type { BuilderFeedbackEntry } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

const STATUS_META: Record<
  BuilderFeedbackEntry["status"],
  { label: string; icon: typeof CheckCircle; className: string }
> = {
  COMPLETED: { label: "Completed", icon: CheckCircle, className: "text-gold" },
  PENDING: { label: "Pending", icon: Clock, className: "text-subtle" },
  GENERATING: { label: "Generating", icon: Clock, className: "text-subtle" },
  FAILED: { label: "Unavailable", icon: WarningCircle, className: "text-amber-400" },
};

/**
 * Authenticated dashboard history of the viewer's own weekly feedback
 * reports (status + score summary only; detail lives on the project
 * page behind the authorized reader). Renders nothing when the builder
 * has no reports yet.
 */
export function WeeklyFeedbackHistory({ entries }: { entries: BuilderFeedbackEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <section aria-label="Your weekly feedback" className="mt-10">
      <h2 className="font-display flex items-center gap-2 text-lg font-medium tracking-tight">
        <Sparkle className="h-5 w-5 text-gold" weight="fill" /> Your weekly feedback
        <span className="font-mono text-[11px] font-normal text-subtle">
          {entries.length} {entries.length === 1 ? "report" : "reports"}
        </span>
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        Private end-of-week evaluations for your launches. Open a project to
        read the full report — feedback is visible only to you and admins.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        {entries.map((entry) => {
          const meta = STATUS_META[entry.status];
          const Icon = meta.icon;
          return (
            <Link
              key={`${entry.projectId}-${entry.cycleId}`}
              href={`/project/${entry.projectSlug}`}
              className="glass glass-lift group flex items-center gap-3.5 rounded-2xl p-4"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted ${meta.className}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium transition-opacity group-hover:opacity-80">
                  {entry.projectTitle}
                </span>
                <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                  {entry.cycleLabel} · {meta.label}
                  {entry.status === "COMPLETED" && entry.rubricTotal !== null &&
                    ` · ${Math.round(entry.rubricTotal)}/100`}
                  {entry.generatedAt && (
                    <span suppressHydrationWarning> · {formatDate(entry.generatedAt)}</span>
                  )}
                </span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
