import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

export const runtime = "nodejs";

/** Directorate moderation: approve or unapprove a submission. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }
  const { id } = await params;
  const body = (await req.json()) as {
    approved?: boolean;
    disqualified?: boolean;
    title?: string;
    tagline?: string;
    track?: string | null;
  };
  const project = await db.project.findUnique({ where: { id }, select: { id: true } });
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  const data: Record<string, unknown> = {};
  if (typeof body.approved === "boolean") data.approved = body.approved;
  if (typeof body.disqualified === "boolean") data.disqualified = body.disqualified;
  if (typeof body.title === "string" && body.title.trim().length >= 3) {
    data.title = body.title.trim();
  }
  if (typeof body.tagline === "string" && body.tagline.trim().length >= 5) {
    data.tagline = body.tagline.trim();
  }
  if (body.track !== undefined) {
    data.track = body.track ? String(body.track).toUpperCase() : null;
  }

  const updated = await db.project.update({
    where: { id },
    data,
    select: { id: true, approved: true, disqualified: true, title: true, tagline: true, track: true },
  });
  return NextResponse.json({ ok: true, project: updated });
}

/** Directorate moderation: remove spam or off-topic submissions. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }
  const { id } = await params;
  const project = await db.project.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  await db.winnerBadge.deleteMany({ where: { projectId: id } });
  await db.project.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
