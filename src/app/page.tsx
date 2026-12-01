import Link from "next/link";
import { SealCheck as SealCheck, CaretRight as CaretRight, Rocket, Trophy } from "@phosphor-icons/react/ssr";
import { getActiveCycle, cycleLabel } from "@/lib/cycles";
import { getRankedProjectsForCycle } from "@/lib/queries";
import { getCurrentStudent } from "@/lib/auth";
import { Hero } from "@/components/hero";
import { Podium } from "@/components/podium";
import { LaunchFeed } from "@/components/launch-feed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const student = await getCurrentStudent();
  const cycle = await getActiveCycle();
  const projects = await getRankedProjectsForCycle(cycle.id, student?.id ?? null);

  const votingOpen =
    cycle.status === "ACTIVE" && new Date(cycle.endDate).getTime() > Date.now();

  const top3 = projects.slice(0, 3);

  return (
    <div>
      <Hero
        cycleLabel={cycleLabel(cycle)}
        endDate={new Date(cycle.endDate).toISOString()}
        signedIn={Boolean(student)}
        viewerName={student?.fullName ?? null}
        viewerMatric={student?.matricNumber ?? null}
        totalBuilds={projects.length}
      />

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        {/* Top 3 podium */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-medium tracking-tight sm:text-xl">
            The Podium
          </h2>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-subtle">
            Top 3 · {cycleLabel(cycle)}
          </span>
        </div>
        <Podium top3={top3} votingOpen={votingOpen} viewerId={student?.id ?? null} />

        {/* Ranked feed */}
        <div className="mt-14">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-medium tracking-tight sm:text-xl">
              This Week&apos;s Launches
            </h2>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-subtle">
              {projects.length} {projects.length === 1 ? "build" : "builds"} · ranked by upvotes
            </span>
          </div>

          {projects.length === 0 ? (
            <div className="glass flex flex-col items-center gap-3 rounded-3xl border-dashed px-6 py-16 text-center">
              <Rocket className="h-8 w-8 text-subtle" />
              <p className="text-base font-medium">No builds yet this week</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                The podium is wide open. Be the first to launch what you
                shipped and set the bar for the department.
              </p>
              <Link
                href="/submit"
                className="mt-2 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
              >
                <Rocket className="h-4 w-4" /> Launch the first build
              </Link>
            </div>
          ) : (
            <LaunchFeed
              projects={projects}
              votingOpen={votingOpen}
              viewerId={student?.id ?? null}
            />
          )}
        </div>

        {/* How it works (shown to visitors; signed-in builders see quick archive/leaderboard links) */}
        {!student ? (
          <div className="glass mt-16 rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                  How it works
                </p>
                <h2 className="font-display mt-1 text-xl font-bold tracking-tight">
                  From local repo to departmental podium
                </h2>
              </div>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Browse past weeks <CaretRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: SealCheck,
                  title: "1. Verify your ID",
                  body: "Snap your FUTA student ID card or 100L JAMB slip. No passwords, just instant verification.",
                },
                {
                  icon: Rocket,
                  title: "2. Launch your build",
                  body: "Add your GitHub repo to auto-fill details, upload screenshots, and publish in seconds.",
                },
                {
                  icon: Trophy,
                  title: "3. Claim the week",
                  body: "Verified students upvote all week. Voting locks Monday 00:00 WAT and the #1 build is crowned.",
                },
              ].map((step) => (
                <div key={step.title} className="rounded-2xl border border-border bg-muted/40 p-5">
                  <step.icon className="h-5 w-5 text-accent" />
                  <p className="mt-3 text-sm font-semibold">{step.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
