import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar as Calendar, Crown, DownloadSimple as DownloadSimple, ShieldWarning as ShieldWarning, Sparkle, Trophy } from "@phosphor-icons/react/ssr";
import { getCurrentStudent } from "@/lib/auth";
import { getActiveCycle, cycleLabel, monthName } from "@/lib/cycles";
import { db } from "@/lib/db";
import { RolloverButton, DeleteProjectButton } from "@/components/admin-actions";
import { AdminFeaturedActions } from "@/components/admin-featured-actions";
import { AdminExplainerBackfillButton } from "@/components/admin-ai-actions";
import { AdminAchievementBackfillButton } from "@/components/admin-achievement-actions";
import { AdminFeedbackRetryButton } from "@/components/admin-feedback-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Directorate Admin" };

export default async function AdminPage() {
  const student = await getCurrentStudent();
  if (!student) redirect("/verify");
  if (!student.isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:py-24">
        <ShieldWarning className="mx-auto h-10 w-10 text-subtle" />
        <h1 className="font-display mt-4 text-2xl font-medium tracking-tight">
          Directorate access only
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          This console is restricted to the ASENS FUTA Directorate. Admin
          accounts are configured by matriculation number in the{" "}
          <span className="font-mono">ADMIN_MATRICS</span> environment
          variable.
        </p>
      </div>
    );
  }

  const cycle = await getActiveCycle();
  const activeProjects = await db.project.findMany({
    where: { cycleId: cycle.id, disqualified: false },
    include: { builder: { select: { fullName: true, matricNumber: true } }, votes: { select: { id: true } } },
    orderBy: { createdAt: "asc" },
  });
  const archived = await db.cycle.findMany({
    where: { status: "ARCHIVED" },
    orderBy: { startDate: "desc" },
    include: {
      winner: { include: { project: { select: { title: true } }, student: { select: { fullName: true } } } },
      featuredProject: { select: { title: true } },
    },
  });
  const missingExplainers = await db.project.count({
    where: { approved: true, disqualified: false, aiSummary: null },
  });
  const feedbackAttention = await db.weeklyFeedbackReport.findMany({
    where: { status: { in: ["FAILED", "PENDING"] } },
    orderBy: { updatedAt: "desc" },
    take: 10,
    select: {
      id: true,
      projectId: true,
      cycleId: true,
      status: true,
      updatedAt: true,
      project: { select: { title: true } },
      cycle: { select: { month: true, year: true } },
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">
          Directorate console
        </p>
        <h1 className="font-display mt-2 text-3xl font-medium tracking-tight sm:text-4xl">
          Admin
        </h1>
      </div>

      {/* Cycle control */}
      <section className="glass rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display flex items-center gap-2 text-lg font-medium tracking-tight">
              <Calendar className="h-5 w-5" /> {cycleLabel(cycle)}
            </h2>
            <p className="mt-1.5 font-mono text-xs text-muted-foreground">
              {new Date(cycle.startDate).toLocaleDateString("en-NG", { day: "numeric", month: "short" })} →{" "}
              {new Date(cycle.endDate).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}{" "}
              · {activeProjects.length} active {activeProjects.length === 1 ? "build" : "builds"}
            </p>
          </div>
          <RolloverButton />
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          The cron job (<span className="font-mono">vercel.json</span>, Mondays 00:00
          WAT) runs this automatically: voting locks, the #1 build is crowned
          Builder of the Week, and the cycle moves to the archive. Use the
          button only for manual adjustments.
        </p>
      </section>

      {/* AI repair controls */}
      <section className="glass mt-8 rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display flex items-center gap-2 text-lg font-medium tracking-tight">
              <Sparkle className="h-5 w-5 text-gold" /> AI maintenance
            </h2>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-muted-foreground">
              Backfill generates missing explainers for approved launches in
              bounded batches. Archived cycles without a Featured Pick can be
              judged from the list below; published picks are protected unless
              an admin explicitly chooses Re-judge.
            </p>
            <p className="mt-2 font-mono text-[11px] text-subtle">
              {missingExplainers} approved {missingExplainers === 1 ? "launch" : "launches"} without an explainer
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <AdminExplainerBackfillButton />
            <AdminAchievementBackfillButton />
          </div>
        </div>

        {feedbackAttention.length > 0 && (
          <div className="mt-5 border-t border-border pt-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
              Weekly feedback needing attention
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {feedbackAttention.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 px-4 py-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{r.project.title}</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                      {monthName(r.cycle.month)} {r.cycle.year} · {r.status.toLowerCase()}
                    </span>
                  </span>
                  <AdminFeedbackRetryButton
                    projectId={r.projectId}
                    cycleId={r.cycleId}
                    projectTitle={r.project.title}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Moderation */}
      <section className="mt-8">
        <h2 className="font-display mb-4 text-lg font-medium tracking-tight">
          Moderate this week&apos;s submissions
        </h2>
        {activeProjects.length === 0 ? (
          <p className="glass rounded-3xl border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
            No submissions to moderate yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {activeProjects.map((p) => (
              <div
                key={p.id}
                className="glass glass-lift flex items-center gap-4 rounded-2xl p-4"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/project/${p.slug}`}
                    className="truncate text-sm font-medium transition-opacity hover:opacity-80"
                  >
                    {p.title}
                  </Link>
                  <p className="mt-0.5 font-mono text-[11px] text-subtle">
                    {p.builder.fullName} · {p.builder.matricNumber} ·{" "}
                    {p.votes.length} {p.votes.length === 1 ? "vote" : "votes"}
                  </p>
                </div>
                <DeleteProjectButton projectId={p.id} title={p.title} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Winner cards */}
      <section className="mt-10">
        <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-medium tracking-tight">
          <Crown className="h-5 w-5 text-gold" /> Builder of the Week cards
        </h2>
        {archived.length === 0 ? (
          <p className="glass rounded-3xl border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
            No crowned winners yet. Cards become available once a week is
            archived.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {archived.map((c) => (
              <div key={c.id} className="glass glass-lift flex items-center gap-4 rounded-2xl p-4">
                <Trophy className="h-5 w-5 shrink-0 text-gold" />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                    {monthName(c.month)} {c.year} · Week {c.weekNumber}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-medium">
                    {c.winner
                      ? `${c.winner.student.fullName} · ${c.winner.project.title}`
                      : "No winner recorded"}
                  </p>
                  {c.featuredProject ? (
                    <p className="mt-0.5 inline-flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <Sparkle className="h-3 w-3 shrink-0 text-gold" /> AI Featured:{" "}
                      {c.featuredProject.title}
                      {c.featuredScore !== null &&
                        ` · ${Math.round(c.featuredScore)}/100`}
                      {c.featuredStatus === "RETRACTED" && " · retracted"}
                    </p>
                  ) : (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-subtle">
                      <Sparkle className="h-3 w-3 shrink-0" /> No AI Featured Pick yet
                    </p>
                  )}
                </div>
                <AdminFeaturedActions
                  cycleId={c.id}
                  projectTitle={c.featuredProject?.title}
                  status={c.featuredStatus}
                />
                {c.winner && (
                  <a
                    href={`/api/winner-card/${c.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Download winner card PNG"
                    title="Download winner card PNG"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-xs font-medium transition-colors hover:border-border-strong"
                  >
                    <DownloadSimple className="h-3.5 w-3.5" /> PNG
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          Winner cards are 1200×675 PNGs with the department logo, ready to
          share on departmental channels.
        </p>
      </section>
    </div>
  );
}
