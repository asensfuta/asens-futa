"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleNotch, Eye, EyeSlash } from "@phosphor-icons/react/ssr";

/**
 * Directorate override for an auto-published AI Featured Pick:
 * retract hides it publicly, restore brings it back. No re-judging —
 * the pick itself never changes here.
 */
export function AdminFeaturedActions({
  cycleId,
  projectTitle,
  status,
}: {
  cycleId: string;
  projectTitle: string;
  status: "PUBLISHED" | "RETRACTED";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function setStatus(next: "PUBLISHED" | "RETRACTED") {
    if (
      next === "RETRACTED" &&
      !window.confirm(
        `Retract the AI Featured Pick "${projectTitle}"? It will disappear from the launchpad.`
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/featured-pick/${cycleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not update the Featured Pick.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {status === "PUBLISHED" ? (
        <button
          type="button"
          onClick={() => setStatus("RETRACTED")}
          disabled={busy}
          aria-label={`Retract AI Featured Pick ${projectTitle}`}
          className="glass-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-red-500 disabled:opacity-50"
        >
          {busy ? <CircleNotch className="h-3.5 w-3.5 animate-spin" /> : <EyeSlash className="h-3.5 w-3.5" />}
          Retract
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setStatus("PUBLISHED")}
          disabled={busy}
          aria-label={`Restore AI Featured Pick ${projectTitle}`}
          className="glass-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
        >
          {busy ? <CircleNotch className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
          Restore
        </button>
      )}
      {error && <p className="max-w-40 text-right text-[11px] text-red-500">{error}</p>}
    </div>
  );
}
