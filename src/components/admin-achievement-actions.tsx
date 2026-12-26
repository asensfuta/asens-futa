"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleNotch, Medal } from "@phosphor-icons/react/ssr";

/** Runs the idempotent historical achievement backfill and reports counts. */
export function AdminAchievementBackfillButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function run() {
    if (
      !window.confirm(
        "Evaluate every builder against current records and award any missing achievements?"
      )
    ) {
      return;
    }
    setBusy(true);
    setResult("");
    try {
      const res = await fetch("/api/admin/achievements/backfill", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult(data.error ?? "Achievement backfill failed.");
        return;
      }
      setResult(
        `Evaluated ${data.studentsEvaluated} builders; granted ${data.awardsGranted} new awards.`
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
        className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-all hover:opacity-85 active:scale-[0.99] disabled:opacity-70"
      >
        {busy ? <CircleNotch className="h-4 w-4 animate-spin" /> : <Medal className="h-4 w-4" />}
        Backfill achievements
      </button>
      {result && (
        <p className="mt-2.5 font-mono text-[11px] text-muted-foreground">{result}</p>
      )}
    </div>
  );
}
