import { NextRequest, NextResponse } from "next/server";
import { verifyIdCard, type VerificationMode } from "@/lib/verification";
import { signVerifyGrant } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    let buffer: Buffer | null = null;
    let mime = "image/png";
    let mode: VerificationMode = "standard";

    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      const modeRaw = form.get("mode");
      if (modeRaw === "custom") mode = "custom";
      if (!(file instanceof File)) {
        return NextResponse.json(
          { status: "rejected", reason: "No ID card image received." },
          { status: 400 }
        );
      }
      if (file.size > 8 * 1024 * 1024) {
        return NextResponse.json(
          { status: "rejected", reason: "Image too large (max 8 MB)." },
          { status: 400 }
        );
      }
      mime = file.type || "image/png";
      buffer = Buffer.from(await file.arrayBuffer());
    } else {
      const body = (await req.json()) as { image?: string; mode?: string };
      if (body.mode === "custom") mode = "custom";
      const match = body.image?.match(/^data:(image\/[a-z+]+);base64,(.+)$/i);
      if (!body.image || !match) {
        return NextResponse.json(
          { status: "rejected", reason: "No ID card image received." },
          { status: 400 }
        );
      }
      mime = match[1];
      buffer = Buffer.from(match[2], "base64");
    }

    const result = await verifyIdCard(buffer, mime, mode);

    if (!result.accepted || !result.fields) {
      return NextResponse.json({
        status: "rejected",
        reason: result.reason,
        provider: result.provider,
      });
    }

    // Sign a short-lived grant so the client cannot self-assert identity.
    const grant = await signVerifyGrant({
      fullName: result.fields.fullName,
      matricNumber: result.fields.matricNumber,
      department: result.fields.department,
      confidence: result.fields.confidence,
      provider: result.provider,
      cardHash: result.cardHash,
    });

    const existing = await db.student.findUnique({
      where: { matricNumber: result.fields.matricNumber },
      select: { fullName: true, level: true, avatarMediaId: true },
    });

    return NextResponse.json({
      status: "ok",
      provider: result.provider,
      grant,
      fields: {
        fullName: result.fields.fullName,
        matricNumber: result.fields.matricNumber,
        department: result.fields.department,
        confidence: result.fields.confidence,
      },
      returningStudent: Boolean(existing),
    });
  } catch (error) {
    console.error("[api/verify-id]", error);
    return NextResponse.json(
      { status: "rejected", reason: "Verification service error. Please try again." },
      { status: 500 }
    );
  }
}
