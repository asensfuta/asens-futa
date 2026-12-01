import { NextRequest, NextResponse } from "next/server";
import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { cycleLabel, monthName } from "@/lib/cycles";
import { initialsOf, levelLabel } from "@/lib/utils";
import { getMediaBytes, mediaUrl } from "@/lib/media";
import { WinnerCardTemplate } from "./card-template";

export const runtime = "nodejs";

async function readLogoDataUri(): Promise<string | null> {
  const candidates = [
    path.join(process.cwd(), "public", "logo.png"),
    path.join(process.cwd(), "logo.png"),
  ];
  for (const file of candidates) {
    try {
      const buf = await readFile(file);
      return `data:image/png;base64,${buf.toString("base64")}`;
    } catch {
      continue;
    }
  }
  return null;
}

async function mediaDataUri(id: string | null): Promise<string | null> {
  if (!id) return null;
  try {
    if (id.startsWith("http://") || id.startsWith("https://")) {
      const url = mediaUrl(id, { avatar: true }) ?? id;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      const mime = res.headers.get("content-type") || "image/jpeg";
      const buf = Buffer.from(await res.arrayBuffer());
      return `data:${mime};base64,${buf.toString("base64")}`;
    }
    const media = await getMediaBytes(id);
    if (!media) return null;
    return `data:${media.mime};base64,${Buffer.from(media.bytes).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ cycleId: string }> }
) {
  const { cycleId } = await params;

  const cycle = await db.cycle.findUnique({ where: { id: cycleId } });
  if (!cycle) {
    return NextResponse.json({ error: "Cycle not found." }, { status: 404 });
  }
  const badge = await db.winnerBadge.findUnique({
    where: { cycleId },
    include: {
      student: true,
      project: true,
    },
  });
  if (!badge) {
    return NextResponse.json(
      { error: "No winner has been crowned for this week yet." },
      { status: 404 }
    );
  }

  const voteCount = await db.vote.count({ where: { projectId: badge.projectId } });

  const element = WinnerCardTemplate({
    logoDataUri: await readLogoDataUri(),
    avatarDataUri: await mediaDataUri(badge.student.avatarMediaId),
    initials: initialsOf(badge.student.fullName),
    fullName: badge.student.fullName,
    matric: badge.student.matricNumber,
    level: levelLabel(badge.student.level) || "Software Engineering",
    projectTitle: badge.project.title,
    tagline: badge.project.tagline,
    techStack: badge.project.techStack,
    voteCount,
    cycleLabel: cycleLabel(cycle),
    month: monthName(cycle.month),
    year: cycle.year,
  });

  return new ImageResponse(element, {
    width: 1200,
    height: 675,
  });
}
