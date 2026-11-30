import { NextRequest, NextResponse } from "next/server";
import { fetchGitHubProfile } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const username = req.nextUrl.searchParams.get("username") ?? "";
  if (!username.trim()) {
    return NextResponse.json({ error: "Username required." }, { status: 400 });
  }
  const profile = await fetchGitHubProfile(username);
  if (!profile) {
    return NextResponse.json({ error: "GitHub account not found." }, { status: 404 });
  }
  return NextResponse.json({ profile });
}
