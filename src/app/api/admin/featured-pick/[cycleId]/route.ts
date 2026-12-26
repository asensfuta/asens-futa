import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { tryEvaluateAndAwardForStudent } from "@/lib/achievements/service";

export const runtime = "nodejs";

/**
 * Directorate control over a cycle's AI Featured Pick.
 *
 * Picks auto-publish at the Monday 00:00 WAT rollover (Slice 3); this
 * endpoint covers the two admin actions:
 * - PATCH { status } retracts/restores an existing pick without judging.
 * - POST { force? } runs a manual judging retry for a pick-less archived
 *   cycle, or replaces a pick only when an admin explicitly requests it.
 *   The automatic rollover remains no-force and idempotent.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ cycleId: string }> }
) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }

  const { cycleId } = await params;
  let force = false;
  try {
    const body = (await req.json().catch(() => ({}))) as { force?: unknown };
    force = body.force === true;
  } catch {
    force = false;
  }

  const cycle = await db.cycle.findUnique({
    where: { id: cycleId },
    select: {
      id: true,
      endDate: true,
      status: true,
      featuredProjectId: true,
      featuredStatus: true,
      featuredScore: true,
      featuredAt: true,
    },
  });
  if (!cycle) {
    return NextResponse.json({ error: "Cycle not found." }, { status: 404 });
  }
  if (cycle.status !== "ARCHIVED") {
    return NextResponse.json(
      { error: "Only archived cycles can be judged." },
      { status: 400 }
    );
  }
  if (!force && cycle.featuredProjectId) {
    return NextResponse.json(
      { error: "This cycle already has an AI Featured Pick. Use PATCH to retract or restore it, or POST with force=true to replace it." },
      { status: 409 }
    );
  }

  const { judgeAndPublishFeaturedPick } = await import("@/lib/featured");
  const detailed = await judgeAndPublishFeaturedPick(
    { id: cycle.id, endDate: cycle.endDate },
    { force }
  );
  // judgeAndPublishFeaturedPick now also returns evaluations when the
  // pick is withheld (below threshold) — so verify the actual publish
  // against the cycle row instead of inferring it from the result.
  const after = detailed
    ? await db.cycle.findUnique({
        where: { id: cycle.id },
        select: { featuredProjectId: true, featuredStatus: true, featuredScore: true },
      })
    : null;
  const published =
    after?.featuredStatus === "PUBLISHED" && after.featuredProjectId
      ? { projectId: after.featuredProjectId, weightedScore: after.featuredScore ?? 0 }
      : null;
  if (published) {
    // A manual publish can complete Featured Builder for the owner.
    // Fail-soft: judging already succeeded and must not be masked.
    const featuredProject = await db.project.findUnique({
      where: { id: published.projectId },
      select: { builderId: true },
    });
    if (featuredProject) {
      await tryEvaluateAndAwardForStudent(featuredProject.builderId);
    }
  }
  if (!published) {
    return NextResponse.json(
      {
        error:
          "AI judging did not publish a pick. Check GEMINI_API_KEY, eligible approved projects, and the minimum score threshold.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    featured: {
      cycleId: cycle.id,
      projectId: published.projectId,
      score: published.weightedScore,
      status: "PUBLISHED",
      at: cycle.endDate,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ cycleId: string }> }
) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }

  const { cycleId } = await params;
  const body = (await req.json()) as { status?: string };
  if (body.status !== "PUBLISHED" && body.status !== "RETRACTED") {
    return NextResponse.json(
      { error: 'Status must be "PUBLISHED" or "RETRACTED".' },
      { status: 400 }
    );
  }

  const cycle = await db.cycle.findUnique({
    where: { id: cycleId },
    select: { id: true, featuredProjectId: true },
  });
  if (!cycle) {
    return NextResponse.json({ error: "Cycle not found." }, { status: 404 });
  }
  if (!cycle.featuredProjectId) {
    return NextResponse.json(
      { error: "This cycle has no AI Featured Pick." },
      { status: 404 }
    );
  }

  const updated = await db.cycle.update({
    where: { id: cycle.id },
    data: { featuredStatus: body.status },
    select: {
      featuredProjectId: true,
      featuredScore: true,
      featuredStatus: true,
      featuredAt: true,
    },
  });

  return NextResponse.json({
    ok: true,
    featured: {
      cycleId: cycle.id,
      projectId: updated.featuredProjectId,
      score: updated.featuredScore,
      status: updated.featuredStatus,
      at: updated.featuredAt,
    },
  });
}
