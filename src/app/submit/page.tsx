import Link from "next/link";
import { getCurrentStudent } from "@/lib/auth";
import { getActiveCycle, cycleLabel } from "@/lib/cycles";
import { db } from "@/lib/db";
import { SubmitForm } from "@/components/submit-form";
import { VerifyModalTrigger } from "@/components/verify-modal";
import { ProjectCard } from "@/components/project-card";
import { Rocket } from "@phosphor-icons/react/ssr";

export const dynamic = "force-dynamic";
export const metadata = { title: "Submit This Week's Project" };

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const isEditMode = (Array.isArray(sp.edit) ? sp.edit[0] : sp.edit) === "1";
  const student = await getCurrentStudent();

  if (!student) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:py-24">
        <Rocket className="mx-auto h-10 w-10 text-subtle" />
        <h1 className="font-display mt-4 text-2xl font-medium tracking-tight">
          Verify your student ID first
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          Submissions are exclusive to verified students of Software
          Engineering, FUTA. One quick photo of your ID card and you are in.
        </p>
        <div className="mt-6 flex justify-center">
          <VerifyModalTrigger className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-opacity hover:opacity-85" />
        </div>
      </div>
    );
  }

  const cycle = await getActiveCycle();
  const existing = await db.project.findUnique({
    where: { builderId_cycleId: { builderId: student.id, cycleId: cycle.id } },
    include: { builder: true, cycle: true, votes: { select: { studentId: true } } },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">
          {cycleLabel(cycle)} · one launch per week
        </p>
        <h1 className="font-display mt-2 text-3xl font-medium tracking-tight sm:text-4xl">
          Submit This Week&apos;s Project
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Anything you shipped counts: a campus tool, a freelance client build,
          a hackathon prototype, an open-source PR with a demo. Voting closes{" "}
          {new Date(cycle.endDate).toLocaleDateString("en-NG", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}{" "}
          at 00:00 WAT.
        </p>
      </div>

      {existing && !isEditMode ? (
        <div className="flex flex-col gap-4">
          <div className="glass rounded-3xl p-5">
            <h2 className="font-display text-base font-medium">You already launched this week</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              One project per builder per week keeps the race fair. Gather
              upvotes, then come back next Monday for a fresh cycle.
            </p>
          </div>
          <ProjectCard
            project={{
              ...existing,
              voteCount: existing.votes.length,
              hasVoted: false,
              winnerCycleId: undefined,
            }}
            rank={0}
            votingOpen={false}
            viewerId={student.id}
          />
          <div className="flex items-center justify-center gap-4">
            <Link
              href={`/project/${existing.slug}`}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              View your launch page
            </Link>
            <Link
              href="/submit?edit=1"
              className="glass-btn rounded-full px-4 py-1.5 text-sm font-medium"
            >
              Edit launch
            </Link>
          </div>
        </div>
      ) : (
        <SubmitForm
          cycleLabel={cycleLabel(cycle)}
          builder={{
            id: student.id,
            fullName: student.fullName,
            matricNumber: student.matricNumber,
            level: student.level,
            avatarMediaId: student.avatarMediaId,
          }}
          initialProject={
            existing && isEditMode
              ? {
                  id: existing.id,
                  slug: existing.slug,
                  title: existing.title,
                  tagline: existing.tagline,
                  description: existing.description,
                  demoUrl: existing.demoUrl,
                  repoUrl: existing.repoUrl,
                  techStack: existing.techStack,
                  thumbnailMediaId: existing.thumbnailMediaId,
                  screenshotIds: existing.screenshotIds,
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
