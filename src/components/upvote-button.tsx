"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CaretUp as CaretUp, Lock } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

export function UpvoteButton({
  projectId,
  initialCount,
  initialVoted,
  signedIn,
  isOwn,
  votingOpen,
  size = "md",
}: {
  projectId: string;
  initialCount: number;
  initialVoted: boolean;
  signedIn: boolean;
  isOwn: boolean;
  votingOpen: boolean;
  size?: "sm" | "md";
}) {
  const [count, setCount] = useState(initialCount);
  const [voted, setVoted] = useState(initialVoted);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();

  const locked = !votingOpen;

  async function toggle() {
    if (locked) return;
    if (!signedIn) {
      router.push("/verify");
      return;
    }
    if (isOwn) return;
    setBusy(true);
    // Optimistic
    const nextVoted = !voted;
    setVoted(nextVoted);
    setCount((c) => c + (nextVoted ? 1 : -1));
    try {
      const res = await fetch(`/api/projects/${projectId}/vote`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setVoted(!nextVoted);
        setCount((c) => c + (nextVoted ? -1 : 1));
        if (res.status === 401) router.push("/verify");
        return;
      }
      setVoted(Boolean(data.voted));
      setCount(Number(data.count) || 0);
      startTransition(() => router.refresh());
    } catch {
      setVoted(!nextVoted);
      setCount((c) => c + (nextVoted ? -1 : 1));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || locked || (signedIn && isOwn)}
      aria-pressed={voted}
      aria-label={locked ? "Voting locked" : isOwn ? "You cannot upvote your own project" : "Upvote project"}
      title={
        locked
          ? "Voting is locked for archived weeks"
          : isOwn
            ? "You cannot upvote your own project"
            : signedIn
              ? "Toggle upvote"
              : "Verify your ID to upvote"
      }
      className={cn(
        "group flex items-center gap-1.5 rounded-full border font-medium transition-all active:scale-95 disabled:cursor-not-allowed",
        size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm",
        voted
          ? "border-accent bg-accent text-accent-foreground"
          : "glass-btn border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
        locked && "opacity-60",
        isOwn && signedIn && "opacity-50"
      )}
    >
      {locked ? (
        <Lock className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />
      ) : (
        <CaretUp
          className={cn(
            "transition-transform",
            size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4",
            voted && "-translate-y-px"
          )}
          weight="bold"
        />
      )}
      <span className="font-mono tabular-nums">{count}</span>
    </button>
  );
}
