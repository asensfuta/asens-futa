import { getCurrentStudent } from "@/lib/auth";
import { getActiveCycle, cycleLabel } from "@/lib/cycles";
import { db } from "@/lib/db";
import { SubmitForm } from "@/components/submit-form";
import { VerifyModalTrigger } from "@/components/verify-modal";
import { Rocket } from "@phosphor-icons/react/ssr";

export const dynamic = "force-dynamic";
export const metadata = { title: "Submit This Week's Project" };

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const editParam = Array.isArray(sp.edit) ? sp.edit[0] : sp.edit;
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
  const editingProject = editParam
    ? await db.project.findFirst({
        where: {
          builderId: student.id,
          cycleId: cycle.id,
          ...(editParam !== "1" ? { slug: editParam } : {}),
        },
      })
    : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">
          {cycleLabel(cycle)}
        </p>
        <h1 className="font-display mt-2 text-3xl font-medium tracking-tight sm:text-4xl">
          {editingProject ? "Edit Your Launch" : "Submit This Week's Project"}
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
          editingProject
            ? {
                id: editingProject.id,
                slug: editingProject.slug,
                title: editingProject.title,
                tagline: editingProject.tagline,
                description: editingProject.description,
                demoUrl: editingProject.demoUrl,
                repoUrl: editingProject.repoUrl,
                techStack: editingProject.techStack,
                thumbnailMediaId: editingProject.thumbnailMediaId,
                screenshotIds: editingProject.screenshotIds,
              }
            : undefined
        }
      />
    </div>
  );
}
