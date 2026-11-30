import { NextRequest, NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/auth";
import { saveMedia } from "@/lib/media";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  try {
    const form = await req.formData();
    const file = form.get("file");
    const kindRaw = form.get("kind");
    const kind = kindRaw === "avatar" || kindRaw === "thumbnail" || kindRaw === "screenshot"
      ? kindRaw
      : null;
    if (!(file instanceof File) || !kind) {
      return NextResponse.json({ error: "Missing file or kind." }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const result = await saveMedia(kind, file.type || "image/png", bytes);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, id: result.id, url: `/api/media/${result.id}` });
  } catch (error) {
    console.error("[api/media]", error);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
