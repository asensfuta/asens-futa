import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { readVerifyGrant, setSessionCookie, signSession } from "@/lib/auth";
import { isAdminMatric } from "@/lib/admin";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { grant?: string };
    if (!body.grant) {
      return NextResponse.json({ error: "Missing verification grant." }, { status: 400 });
    }
    const grant = await readVerifyGrant(body.grant);
    if (!grant) {
      return NextResponse.json(
        { error: "Verification grant expired. Please verify your ID card again." },
        { status: 401 }
      );
    }

    const admin = isAdminMatric(grant.matricNumber);

    const student = await db.student.upsert({
      where: { matricNumber: grant.matricNumber },
      update: {
        idCardHash: grant.cardHash,
        isAdmin: admin,
      },
      create: {
        matricNumber: grant.matricNumber,
        fullName: grant.fullName,
        isAdmin: admin,
        idCardHash: grant.cardHash,
      },
    });

    const session = await signSession({
      sub: student.id,
      matric: student.matricNumber,
      admin: student.isAdmin,
    });
    await setSessionCookie(session);

    return NextResponse.json({
      ok: true,
      student: {
        id: student.id,
        fullName: student.fullName,
        matricNumber: student.matricNumber,
        level: student.level,
        isAdmin: student.isAdmin,
      },
    });
  } catch (error) {
    console.error("[api/auth/complete]", error);
    return NextResponse.json({ error: "Could not complete sign-in." }, { status: 500 });
  }
}
