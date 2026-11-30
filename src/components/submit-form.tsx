"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GithubLogo as GithubLogo, Globe, ImageSquare as ImageSquare, CircleNotch as CircleNotch, Plus, X } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";
import { uploadImage } from "@/lib/client-image";

type Shot = { id: string; url: string };

export function SubmitForm({ cycleLabel }: { cycleLabel: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [thumbnail, setThumbnail] = useState<Shot | null>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function addTag() {
    const t = tagInput.trim();
    if (!t) return;
    if (tags.length >= 8) {
      setError("Up to 8 tech tags.");
      return;
    }
    if (t.length > 24) {
      setError("Tech tags must be 24 characters or fewer.");
      return;
    }
    if (!tags.includes(t)) setTags((x) => [...x, t]);
    setTagInput("");
    setError("");
  }

  async function onThumb(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    const res = await uploadImage(f, "thumbnail");
    setUploading(false);
    if ("error" in res) setError(res.error);
    else setThumbnail(res);
    e.target.value = "";
  }

  async function onShot(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (shots.length + files.length > 3) {
      setError("Up to 3 screenshots.");
      return;
    }
    setUploading(true);
    for (const f of files) {
      const res = await uploadImage(f, "screenshot");
      if ("error" in res) {
        setError(res.error);
        break;
      }
      setShots((s) => [...s, res]);
    }
    setUploading(false);
  }

  async function submit() {
    setError("");
    if (title.trim().length < 3) return setError("Give your build a title (3+ characters).");
    if (tagline.trim().length < 5) return setError("Add a one-line tagline (5+ characters).");
    if (description.trim().length < 30)
      return setError("Describe the build in at least 30 characters.");

    setBusy(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          tagline: tagline.trim(),
          description: description.trim(),
          demoUrl: demoUrl.trim() || undefined,
          repoUrl: repoUrl.trim() || undefined,
          techStack: tags,
          thumbnailMediaId: thumbnail?.id ?? undefined,
          screenshotIds: shots.map((s) => s.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit the project.");
        return;
      }
      router.push(`/project/${data.slug}`);
      router.refresh();
    } catch {
      setError("Network error — try again.");
    } finally {
      setBusy(false);
    }
  }

  const ready =
    title.trim().length >= 3 &&
    tagline.trim().length >= 5 &&
    description.trim().length >= 30;

  return (
    <div className="flex flex-col gap-5">
      <div className="glass rounded-3xl p-5 sm:p-6">
        <label className="block">
          <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
            Project title
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. CoursePadi"
            maxLength={80}
            className="frost-pill"
          />
        </label>
        <label className="mt-4 block">
          <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
            One-line tagline
          </span>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Past questions, solved together."
            maxLength={120}
            className="frost-pill"
          />
        </label>
        <label className="mt-4 block">
          <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
            Description
          </span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={6}
            maxLength={4000}
            placeholder="What did you build, who is it for, what problem does it solve, and what did you learn?"
            className="frost-pill w-full resize-none rounded-3xl px-5 py-4 text-sm"
          />
          <span className="mt-1 block text-right font-mono text-[11px] text-subtle">
            {description.length}/4000
          </span>
        </label>

        <label className="mt-2 block">
          <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
            Tech stack (press Enter to add, max 8)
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
              placeholder={tags.length === 0 ? "React, Flask, Postgres..." : "add another"}
              className="min-w-[120px] flex-1 bg-transparent text-sm outline-none"
              maxLength={24}
            />
          </div>
        </label>
      </div>

      <div className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Links
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              <Globe className="h-3.5 w-3.5" /> Live demo URL
            </span>
            <input
              value={demoUrl}
              onChange={(e) => setDemoUrl(e.target.value)}
              placeholder="https://yourbuild.vercel.app"
              className="frost-pill"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              <GithubLogo className="h-3.5 w-3.5" /> GitHub repo URL
            </span>
            <input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/you/yourbuild"
              className="frost-pill"
            />
          </label>
        </div>
      </div>

      <div className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Media
        </h2>
        <div className="mt-4 grid grid-cols-4 gap-3">
          <label className="glass col-span-2 flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-dashed text-center transition-colors hover:border-foreground/40">
            {thumbnail ? (
               
              <img src={thumbnail.url} alt="Project thumbnail" className="h-full w-full rounded-2xl object-cover" />
            ) : (
              <>
                <ImageSquare className="h-5 w-5 text-subtle" />
                <span className="px-2 font-mono text-[10px] uppercase tracking-wider text-subtle">
                  thumbnail
                </span>
              </>
            )}
            <input type="file" accept="image/*" onChange={onThumb} className="hidden" aria-label="Upload thumbnail" />
          </label>
          {shots.map((s) => (
            <div key={s.id} className="relative col-span-1 aspect-[4/3] overflow-hidden rounded-2xl border border-border">
              <img src={s.url} alt="Screenshot" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setShots((x) => x.filter((y) => y.id !== s.id))}
                aria-label="Remove screenshot"
                className="absolute right-1.5 top-1.5 rounded-full bg-background/90 p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {shots.length < 3 && (
            <label className="glass col-span-1 flex aspect-[4/3] cursor-pointer items-center justify-center rounded-2xl border-dashed transition-colors hover:border-foreground/40">
              <Plus className="h-5 w-5 text-subtle" />
              <input type="file" accept="image/*" multiple onChange={onShot} className="hidden" aria-label="Add screenshots" />
            </label>
          )}
        </div>
        <p className="mt-3 font-mono text-[11px] text-subtle">
          Thumbnail + up to 3 screenshots · images are compressed before upload
        </p>
      </div>

      {error && (
        <p className="glass rounded-2xl px-4 py-3 text-sm font-medium text-red-500">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={busy || !ready}
        className={cn(
          "inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-medium transition-all active:scale-[0.99] sm:w-auto sm:self-start",
          ready
            ? "bg-foreground text-background hover:opacity-85"
            : "cursor-not-allowed bg-muted text-subtle"
        )}
      >
        {busy ? (
          <>
            <CircleNotch className="h-4 w-4 animate-spin" /> Launching...
          </>
        ) : (
          <>
            Launch into {cycleLabel}
          </>
        )}
      </button>
      {uploading && (
        <p className="flex items-center gap-2 font-mono text-[11px] text-subtle">
          <CircleNotch className="h-3.5 w-3.5 animate-spin" /> compressing and uploading images...
        </p>
      )}
    </div>
  );
}
