"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleNotch, Eye, EyeSlash, Sparkle } from "@phosphor-icons/react/ssr";

/**
 * Directorate override for an auto-published AI Featured Pick:
 * retract hides it publicly, restore brings it back. Manual judging can
 * fill a missing pick; replacing an existing pick is a separate explicit
 * force action.
 */
export function AdminFeaturedActions({
  cycleId,
  projectTitle,
  status,
}: {
  cycleId: string;
  projectTitle?: string;
  status: "PUBLISHED" | "RETRACTED" | null;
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

  async function judge(force: boolean) {
    const message = force
      ? "Replace this cycle's AI Featured Pick by re-judging it now?"
      : "Run blinded AI judging for this archived cycle now?";
    if (!window.confirm(message)) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/featured-pick/${cycleId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not judge this cycle.");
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
        <>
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
          <button
            type="button"
            onClick={() => judge(true)}
            disabled={busy}
            aria-label={`Re-judge AI Featured Pick for ${projectTitle}`}
            className="text-[11px] font-medium text-subtle transition-colors hover:text-foreground disabled:opacity-50"
          >
            Re-judge
          </button>
        </>
      ) : status === "RETRACTED" ? (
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
      ) : (
        <button
          type="button"
          onClick={() => judge(false)}
          disabled={busy}
          aria-label="Judge AI Featured Pick for this archived cycle"
          className="glass-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
        >
          {busy ? <CircleNotch className="h-3.5 w-3.5 animate-spin" /> : <Sparkle className="h-3.5 w-3.5" />}
          Judge pick
        </button>
      )}
      {error && <p className="max-w-44 text-right text-[11px] text-red-500">{error}</p>}
    </div>
  );
}
