import { NextRequest, NextResponse } from "next/server";
import { getMediaBytes } from "@/lib/media";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const media = await getMediaBytes(id);
  if (!media) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return new Response(new Uint8Array(media.bytes), {
    headers: {
      "Content-Type": media.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
