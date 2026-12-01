"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleNotch as CircleNotch, ArrowsClockwise as ArrowsClockwise, Trash as Trash } from "@phosphor-icons/react/ssr";

export function RolloverButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function run() {
    if (
      !window.confirm(
        "Run the weekly rollover now? Any week whose window has ended will be archived and its winner crowned."
      )
    ) {
      return;
    }
    setBusy(true);
    setResult("");
    try {
      const res = await fetch("/api/admin/rollover", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setResult(data.error ?? "Rollover failed.");
        return;
      }
      setResult(
        data.archived > 0
          ? `Archived ${data.archived} cycle(s). New cycle: ${data.activeCycle.label}.`
          : `Nothing to archive. Active cycle: ${data.activeCycle.label}.`
      );
      router.refresh();
    } catch {
      setResult("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-all hover:opacity-85 active:scale-[0.99] disabled:opacity-70"
      >
        {busy ? <CircleNotch className="h-4 w-4 animate-spin" /> : <ArrowsClockwise className="h-4 w-4" />}
        Run weekly rollover
      </button>
      {result && (
        <p className="mt-2.5 font-mono text-[11px] text-muted-foreground">{result}</p>
      )}
    </div>
  );
}

export function DeleteProjectButton({ projectId, title }: { projectId: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`Remove "${title}"? This also deletes its votes and comments.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/projects/${projectId}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={busy}
      aria-label={`Remove ${title}`}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-red-500/50 hover:text-red-500 disabled:opacity-50"
    >
      {busy ? <CircleNotch className="h-4 w-4 animate-spin" /> : <Trash className="h-4 w-4" />}
    </button>
  );
}
