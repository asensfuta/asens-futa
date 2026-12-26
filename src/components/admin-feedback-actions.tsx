"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowClockwise, CircleNotch } from "@phosphor-icons/react/ssr";

/** Directorate retry for one weekly feedback report (sanitized errors only). */
export function AdminFeedbackRetryButton({
  projectId,
  cycleId,
  projectTitle,
}: {
  projectId: string;
  cycleId: string;
  projectTitle: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function retry() {
    if (
      !window.confirm(
        `Retry weekly AI feedback for "${projectTitle}"? This calls the AI provider again if it is configured.`
      )
    ) {
      return;
    }
    setBusy(true);
    setResult("");
    try {
      const res = await fetch(
        `/api/admin/projects/${projectId}/feedback/retry?cycle=${encodeURIComponent(cycleId)}`,
        { method: "POST" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult(data.error ?? "Feedback retry failed.");
        return;
      }
      setResult("Feedback regenerated.");
      router.refresh();
    } catch {
      setResult("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={retry}
        disabled={busy}
        aria-label={`Retry weekly feedback for ${projectTitle}`}
        className="glass-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
      >
        {busy ? (
          <CircleNotch className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ArrowClockwise className="h-3.5 w-3.5" />
        )}
        Retry feedback
      </button>
      {result && <span className="max-w-44 text-right text-[11px] text-muted-foreground">{result}</span>}
    </span>
  );
}
