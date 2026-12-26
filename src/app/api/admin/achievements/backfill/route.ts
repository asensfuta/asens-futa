import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { backfillAllAchievements } from "@/lib/achievements/service";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Directorate-only historical backfill: evaluates every student against
 * current database records and awards anything missing. Idempotent —
 * re-running grants nothing new unless records changed in between.
 */
export async function POST() {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }

  try {
    const result = await backfillAllAchievements();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[api/admin/achievements/backfill]", error);
    return NextResponse.json(
      { error: "Achievement backfill failed. Please try again." },
      { status: 500 }
    );
  }
}
