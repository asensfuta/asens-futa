import { NextRequest, NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { backfillProjectExplainers } from "@/lib/explainers";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Directorate-only repair pass for approved projects that predate AI
 * explainers or were approved while Gemini was unavailable. The batch is
 * capped in lib/explainers.ts so one admin click cannot monopolize the
 * provider or the serverless time budget.
 */
export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }

  let limit = 10;
  try {
    const body = (await req.json().catch(() => ({}))) as { limit?: unknown };
    if (typeof body.limit === "number" && Number.isFinite(body.limit)) {
      limit = body.limit;
    }
  } catch {
    limit = 10;
  }

  try {
    const result = await backfillProjectExplainers(limit);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[api/admin/ai/backfill-explainers]", error);
    return NextResponse.json(
      { error: "Explainer backfill failed. Please try again." },
      { status: 500 }
    );
  }
}
