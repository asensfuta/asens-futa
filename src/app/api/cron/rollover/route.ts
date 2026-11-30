import { NextRequest, NextResponse } from "next/server";
import { runRollover, cycleLabel } from "@/lib/cycles";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Weekly rollover endpoint hit by Vercel Cron (Monday 00:00 WAT = Sunday
 * 23:00 UTC). Protected with a shared CRON_SECRET.
 */
async function handle(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  const expected = process.env.CRON_SECRET ?? "";
  if (!expected || auth !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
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
    console.error("[api/cron/rollover]", error);
    return NextResponse.json({ error: "Rollover failed." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
