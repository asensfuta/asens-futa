import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent, hashPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentStudent();
  if (!admin || !admin.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }

  const { id } = await params;
  const target = await db.student.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  const body = (await req.json()) as {
    fullName?: string;
    matricNumber?: string;
    level?: string | null;
    isAdmin?: boolean;
    newPassword?: string;
  };

  const data: Record<string, unknown> = {};
  if (typeof body.fullName === "string" && body.fullName.trim().length >= 2) {
    data.fullName = body.fullName.trim();
  }
  if (typeof body.matricNumber === "string" && body.matricNumber.trim().length >= 4) {
    data.matricNumber = body.matricNumber.trim().toUpperCase();
  }
  if (body.level !== undefined) {
    data.level = body.level === null || body.level === "" ? null : String(body.level);
  }
  if (typeof body.isAdmin === "boolean" && target.id !== admin.id) {
    data.isAdmin = body.isAdmin;
  }
  if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
    if (body.newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }
    data.passwordHash = hashPassword(body.newPassword);
  }

  const updated = await db.student.update({
    where: { id },
    data,
    select: {
      id: true,
      fullName: true,
      matricNumber: true,
      level: true,
      isAdmin: true,
    },
  });

  return NextResponse.json({ ok: true, student: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentStudent();
  if (!admin || !admin.isAdmin) {
    return NextResponse.json({ error: "Directorate admins only." }, { status: 403 });
  }

  const { id } = await params;
  if (id === admin.id) {
    return NextResponse.json(
      { error: "You cannot delete your own active admin account." },
      { status: 400 }
    );
  }

  const target = await db.student.findUnique({ where: { id }, select: { id: true } });
  if (!target) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  await db.student.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
