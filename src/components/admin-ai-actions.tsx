"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleNotch, Sparkle } from "@phosphor-icons/react/ssr";

/** Runs one bounded explainer backfill batch and reports its outcome. */
export function AdminExplainerBackfillButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function run() {
    if (
      !window.confirm(
        "Generate explainers for up to 10 approved launches that do not have one yet?"
      )
    ) {
      return;
    }
    setBusy(true);
    setResult("");
    try {
      const res = await fetch("/api/admin/ai/backfill-explainers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: 10 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult(data.error ?? "Explainer backfill failed.");
        return;
      }
      setResult(
        `Attempted ${data.attempted}, generated ${data.generated}, failed ${data.failed}; ${data.remaining} remaining.`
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
        {busy ? <CircleNotch className="h-4 w-4 animate-spin" /> : <Sparkle className="h-4 w-4" />}
        Backfill explainers (10)
      </button>
      {result && (
        <p className="mt-2.5 max-w-64 text-right font-mono text-[11px] text-muted-foreground">
          {result}
        </p>
      )}
    </div>
  );
}
