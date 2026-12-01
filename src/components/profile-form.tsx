"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle as CheckCircle, CircleNotch as CircleNotch, X } from "@phosphor-icons/react/ssr";
import { Avatar } from "./avatar";
import { cn } from "@/lib/utils";
import { uploadImage } from "@/lib/client-image";

type StudentProp = {
  fullName: string;
  matricNumber: string;
  level: string | null;
  bio: string | null;
  techStack: string[];
  portfolioUrl: string | null;
  twitterUrl: string | null;
  linkedinUrl: string | null;
  githubUsername: string | null;
  avatarMediaId: string | null;
};

const LEVELS = ["100", "200", "300", "400", "500"];

export function ProfileForm({ student }: { student: StudentProp }) {
  const router = useRouter();
  const [avatarMediaId, setAvatarMediaId] = useState(student.avatarMediaId);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [level, setLevel] = useState(student.level ?? "");
  const [bio, setBio] = useState(student.bio ?? "");
  const [tags, setTags] = useState<string[]>(student.techStack);
  const [tagInput, setTagInput] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState(student.portfolioUrl ?? "");
  const [twitterUrl, setTwitterUrl] = useState(student.twitterUrl ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(student.linkedinUrl ?? "");
  const [githubInput, setGithubInput] = useState(student.githubUsername ?? "");
  const [githubVerified, setGithubVerified] = useState<string | null>(student.githubUsername);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    e.target.value = "";
    const res = await uploadImage(f, "avatar");
    if ("error" in res) {
      setError(res.error);
      return;
    }
    setAvatarMediaId(res.id);
    setAvatarPreview(res.url);
  }

  function addTag() {
    const t = tagInput.trim();
    if (!t) return;
    if (t.length > 24) return setError("Tech tags must be 24 characters or fewer.");
    if (tags.length >= 8) return setError("Up to 8 tech tags.");
    if (!tags.includes(t)) setTags((x) => [...x, t]);
    setTagInput("");
    setError("");
  }

  async function verifyGithub() {
    setError("");
    const u = githubInput.trim().replace(/^@/, "");
    if (!u) {
      setGithubVerified(null);
      return;
    }
    const res = await fetch(`/api/github-user?username=${encodeURIComponent(u)}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "GitHub account not found.");
      setGithubVerified(null);
      return;
    }
    setGithubVerified(data.profile.login);
    setGithubInput(data.profile.login);
    setMessage(`GitHub verified: @${data.profile.login}`);
  }

  async function save() {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          avatarMediaId,
          level: level || null,
          bio,
          techStack: tags,
          portfolioUrl,
          twitterUrl,
          linkedinUrl,
          githubUsername: githubVerified,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save your profile.");
        return;
      }
      setMessage("Profile saved.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Identity */}
      <div className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Identity (from your verified ID card)
        </h2>
        <div className="mt-4 flex items-center gap-4">
          <label className="relative cursor-pointer">
            <Avatar
              mediaId={avatarMediaId}
              name={student.fullName}
              className="h-16 w-16 text-xl"
              ringClass="ring-2 ring-gold ring-offset-2 ring-offset-background"
            />
            <span className="absolute -bottom-1 -right-1 rounded-full border border-border bg-background p-1">
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path d="M8.5 1.5l2 2L4 10l-2.5.5L2 8l6.5-6.5z" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </span>
            <input type="file" accept="image/*" onChange={onAvatar} className="hidden" aria-label="Upload profile photo" />
          </label>
          <div className="leading-tight">
            <p className="text-base font-medium">{student.fullName}</p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              {student.matricNumber}
            </p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-subtle">
              tap avatar to change photo
            </p>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Academic & bio
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              Academic level
            </span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="frost-pill appearance-none"
            >
              <option value="">Select level</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l} Level
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              Bio
            </span>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={280}
              placeholder="Frontend-leaning fullstack builder. Loves shipping campus tools with React and FastAPI."
              className="frost-pill w-full resize-none rounded-3xl px-5 py-4 text-sm"
            />
            <span className="mt-1 block text-right font-mono text-[11px] text-subtle">
              {bio.length}/280
            </span>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              Tech stack (Enter to add, max 8)
            </span>
            <div className="frost-pill flex flex-wrap items-center gap-1.5 !py-2.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-[11px]"
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => setTags((x) => x.filter((y) => y !== t))}
                    aria-label={`Remove ${t}`}
                    className="text-subtle hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                onBlur={addTag}
                placeholder="TypeScript, Next.js, Prisma..."
                className="min-w-[120px] flex-1 bg-transparent text-sm outline-none"
                maxLength={24}
              />
            </div>
          </label>
        </div>
      </div>

      {/* Links */}
      <div className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Links & GitHub
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              Portfolio URL
            </span>
            <input
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://you.dev"
              className="frost-pill"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              X / Twitter URL
            </span>
            <input
              value={twitterUrl}
              onChange={(e) => setTwitterUrl(e.target.value)}
              placeholder="https://x.com/you"
              className="frost-pill"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              LinkedIn URL
            </span>
            <input
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/you"
              className="frost-pill"
            />
          </label>
          <div>
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              GitHub username
            </span>
            <div className="flex gap-2">
              <input
                value={githubInput}
                onChange={(e) => setGithubInput(e.target.value)}
                placeholder="Resolutefemi"
                className="frost-pill font-mono"
              />
              <button
                type="button"
                onClick={verifyGithub}
                className="glass-btn shrink-0 rounded-full px-4 text-sm font-medium"
              >
                Verify
              </button>
            </div>
            {githubVerified && (
              <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                Linked: @{githubVerified}
              </p>
            )}
          </div>
        </div>
      </div>

      {(error || message) && (
        <p
          className={cn(
            "glass rounded-2xl px-4 py-3 text-sm font-medium",
            error ? "text-red-500" : "text-foreground"
          )}
        >
          {message && <CheckCircle className="mr-1.5 inline h-4 w-4" />}
          {message || error}
        </p>
      )}

      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3.5 text-sm font-medium text-background transition-all hover:opacity-85 active:scale-[0.99] disabled:opacity-70 sm:w-auto sm:self-start"
      >
        {saving && <CircleNotch className="h-4 w-4 animate-spin" />}
        Save profile
      </button>
    </div>
  );
}
