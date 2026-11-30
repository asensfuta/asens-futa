import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { runRollover, cycleLabel } from "@/lib/cycles";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST() {
  const student = await getCurrentStudent();
  if (!student || !student.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }
  try {
    const result = await runRollover();
    return NextResponse.json({
      ok: true,
      archived: result.archived,
      activeCycle: {
        id: result.cycle.id,
        label: cycleLabel(result.cycle),
        startDate: result.cycle.startDate,
        endDate: result.cycle.endDate,
      },
    });
  } catch (error) {
    console.error("[api/admin/rollover]", error);
    return NextResponse.json({ error: "Rollover failed." }, { status: 500 });
  }
}
