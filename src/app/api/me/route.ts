import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { fetchGitHubProfile } from "@/lib/github";
import { isValidMediaRef } from "@/lib/media";
import { isValidHttpUrl } from "@/lib/utils";

export const runtime = "nodejs";

const LEVELS = new Set(["100", "200", "300", "400", "500"]);

export async function GET() {
  const student = await getCurrentStudent();
  if (!student) return NextResponse.json({ student: null }, { status: 401 });
  const { idCardHash: _hash, ...safe } = student;
  void _hash;
  return NextResponse.json({ student: safe });
}

export async function PATCH(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "Sign in to update your profile." }, { status: 401 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const data: Record<string, unknown> = {};

  if (body.level !== undefined) {
    if (body.level === null || body.level === "") data.level = null;
    else if (typeof body.level === "string" && LEVELS.has(body.level)) data.level = body.level;
    else return NextResponse.json({ error: "Invalid academic level." }, { status: 400 });
  }

  if (body.bio !== undefined) {
    const bio = typeof body.bio === "string" ? body.bio.trim() : "";
    if (bio.length > 280) {
      return NextResponse.json({ error: "Bio must be 280 characters or fewer." }, { status: 400 });
    }
    data.bio = bio || null;
  }

  if (body.techStack !== undefined) {
    const tags = Array.isArray(body.techStack) ? body.techStack : [];
    const clean = tags
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);
    if (clean.some((t) => t.length > 24)) {
      return NextResponse.json({ error: "Tech stack tags must be 24 characters or fewer." }, { status: 400 });
    }
    data.techStack = clean;
  }

  for (const key of ["portfolioUrl", "twitterUrl", "linkedinUrl"] as const) {
    if (body[key] !== undefined) {
      const value = typeof body[key] === "string" ? (body[key] as string).trim() : "";
      if (value && !isValidHttpUrl(value)) {
        return NextResponse.json({ error: `${key} must be a valid http(s) URL.` }, { status: 400 });
      }
      data[key] = value || null;
    }
  }

  if (body.avatarMediaId !== undefined) {
    const mediaId = typeof body.avatarMediaId === "string" ? body.avatarMediaId : "";
    if (mediaId) {
      const valid = await isValidMediaRef(mediaId);
      if (!valid) return NextResponse.json({ error: "Avatar image not found." }, { status: 400 });
    }
    data.avatarMediaId = mediaId || null;
  }

  if (body.githubUsername !== undefined) {
    const username = typeof body.githubUsername === "string" ? body.githubUsername.trim() : "";
    if (!username) {
      data.githubUsername = null;
    } else {
      const profile = await fetchGitHubProfile(username);
      if (!profile) {
        return NextResponse.json(
          { error: `GitHub account "${username}" could not be verified. Check the username and try again.` },
          { status: 400 }
        );
      }
      const taken = await db.student.findFirst({
        where: { githubUsername: profile.login, id: { not: student.id } },
        select: { id: true },
      });
      if (taken) {
        return NextResponse.json(
          { error: `GitHub account @${profile.login} is already linked to another student.` },
          { status: 409 }
        );
      }
      data.githubUsername = profile.login;
    }
  }

  const updated = await db.student.update({
    where: { id: student.id },
    data,
  });
  const { idCardHash: _hash, ...safe } = updated;
  void _hash;
  return NextResponse.json({ ok: true, student: safe });
}
