import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { retryWeeklyFeedbackReport } from "@/lib/feedback";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/admin/projects/:id/feedback/retry?cycle=<cycleId>
 *
 * Directorate-only repair for a weekly feedback report: regenerates a
 * FAILED/PENDING report (or reclaims a stale GENERATING one). The claim
 * is atomic, so concurrent retries cannot double-call the provider.
 * Responses carry only a sanitized outcome — never provider details.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }

  const { id } = await params;
  const cycleId = req.nextUrl.searchParams.get("cycle");
  if (!cycleId) {
    return NextResponse.json({ error: "Missing cycle." }, { status: 400 });
  }

  const project = await db.project.findUnique({
    where: { id },
    select: { id: true, cycleId: true },
  });
  if (!project || project.cycleId !== cycleId) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const result = await retryWeeklyFeedbackReport(id, cycleId);
  if (!result.ok) {
    const status = result.error === "not_found" ? 404 : result.error === "ai_unconfigured" ? 503 : 502;
    const message =
      result.error === "not_found"
        ? "No feedback report exists for this project in that cycle."
        : result.error === "ai_unconfigured"
          ? "AI feedback is not configured (GEMINI_API_KEY missing)."
          : "Feedback generation did not complete. Please try again later.";
    return NextResponse.json({ error: message }, { status });
  }

  return NextResponse.json({ ok: true });
}
