import Link from "next/link";
import { SealCheck as SealCheck, CaretRight as CaretRight, Rocket, Trophy } from "@phosphor-icons/react/ssr";
import { getActiveCycle, cycleLabel } from "@/lib/cycles";
import { getRankedProjectsForCycle } from "@/lib/queries";
import { getCurrentStudent } from "@/lib/auth";
import { Hero } from "@/components/hero";
import { Podium } from "@/components/podium";
import { ProjectCard } from "@/components/project-card";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const student = await getCurrentStudent();
  const cycle = await getActiveCycle();
  const projects = await getRankedProjectsForCycle(cycle.id, student?.id ?? null);

  const votingOpen =
    cycle.status === "ACTIVE" && new Date(cycle.endDate).getTime() > Date.now();

  const top3 = projects.slice(0, 3);
  const rest = projects.slice(3);

  return (
    <div>
      <Hero
        cycleLabel={cycleLabel(cycle)}
        endDate={new Date(cycle.endDate).toISOString()}
        signedIn={Boolean(student)}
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
        <Podium top3={top3} />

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
            <div className="flex flex-col gap-4">
              {rest.map((project, i) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  rank={i + 4}
                  votingOpen={votingOpen}
                  viewerId={student?.id ?? null}
                />
              ))}
            </div>
          )}
        </div>

        {/* How it works */}
        <div className="glass mt-16 rounded-3xl p-6 sm:p-8">
          <h2 className="font-display text-lg font-medium tracking-tight">How the launchpad works</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: SealCheck,
                title: "Verify your ID",
                body: "Snap your FUTA student ID card. We extract your name and SEN/XX/XXXX matric number automatically — no passwords.",
              },
              {
                icon: Rocket,
                title: "Ship and submit",
                body: "Launch one project per weekly cycle with a demo link, repository, tech stack and screenshots.",
              },
              {
                icon: Trophy,
                title: "Claim the week",
                body: "Verified students upvote all week. Voting locks Monday 00:00 WAT; the #1 build is crowned and archived to the hall of fame.",
              },
            ].map((step) => (
              <div key={step.title} className="glass rounded-2xl p-5">
                <step.icon className="h-5 w-5 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium">{step.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
          <Link
            href="/archive"
            className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Browse past weeks in the archive <CaretRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
