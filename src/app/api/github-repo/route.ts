import { NextRequest, NextResponse } from "next/server";
import { fetchGitHubRepo } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) {
    return NextResponse.json({ error: "Missing url parameter." }, { status: 400 });
  }
  const repo = await fetchGitHubRepo(url);
  if (!repo) {
    return NextResponse.json({ error: "GitHub repository not found." }, { status: 404 });
  }
  return NextResponse.json({ repo });
}
