import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getWeeklyFeedbackForViewer } from "@/lib/feedback";

export const runtime = "nodejs";

/**
 * GET /api/projects/:id/feedback?cycle=<cycleId>
 *
 * Private weekly feedback for one project in one cycle. Visible only to
 * the project owner and directorate admins; everyone else (including
 * anonymous callers) receives the same 404 as a missing project, so
 * report existence/status never leaks through this route.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const viewer = await getCurrentStudent();
  if (!viewer) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const { id } = await params;
  const cycleId = req.nextUrl.searchParams.get("cycle");
  if (!cycleId) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const project = await db.project.findUnique({
    where: { id },
    select: { id: true, cycleId: true },
  });
  if (!project || project.cycleId !== cycleId) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const feedback = await getWeeklyFeedbackForViewer(id, cycleId, viewer);
  if (!feedback) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json({ feedback });
}
