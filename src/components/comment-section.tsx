"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChatCircle as ChatCircle, PaperPlaneRight as PaperPlaneRight } from "@phosphor-icons/react/ssr";
import { Avatar } from "./avatar";
import { cn, timeAgo } from "@/lib/utils";

export type CommentItem = {
  id: string;
  body: string;
  createdAt: string;
  student: {
    fullName: string;
    matricNumber: string;
    level: string | null;
    avatarMediaId: string | null;
  };
};

export function CommentSection({
  projectId,
  initialComments,
  signedIn,
}: {
  projectId: string;
  initialComments: CommentItem[];
  signedIn: boolean;
}) {
  const router = useRouter();
  const [comments, setComments] = useState(initialComments);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (text.trim().length < 2) {
      setError("Say a little more (at least 2 characters).");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/projects/${projectId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not post feedback.");
        return;
      }
      setComments((c) => [...c, data.comment]);
      setText("");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Feedback" className="mt-10">
      <h2 className="font-display flex items-center gap-2 text-lg font-medium tracking-tight">
        <ChatCircle className="h-4.5 w-4.5" />
        Feedback
        <span className="font-mono text-xs font-normal text-subtle">
          ({comments.length})
        </span>
      </h2>

      {signedIn ? (
        <div className="glass mt-4 rounded-3xl p-4">
          <label htmlFor="comment" className="sr-only">
            Leave feedback
          </label>
          <textarea
            id="comment"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Drop a note for the builder: what did you like, what would you ship next?"
            rows={3}
            maxLength={600}
            className="frost-pill w-full resize-none rounded-2xl px-4 py-3 text-sm"
          />
          <div className="mt-3 flex items-center justify-between">
            <span className="font-mono text-[11px] text-subtle">
              {text.length}/600
            </span>
            <button
              type="button"
              onClick={submit}
              disabled={busy || text.trim().length < 2}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all active:scale-95",
                text.trim().length < 2
                  ? "cursor-not-allowed bg-muted text-subtle"
                  : "bg-foreground text-background hover:opacity-85"
              )}
            >
              <PaperPlaneRight className="h-4 w-4" />
              {busy ? "Posting..." : "Post feedback"}
            </button>
          </div>
          {error && <p className="mt-2 text-xs font-medium text-red-500">{error}</p>}
        </div>
      ) : (
        <p className="glass mt-4 rounded-2xl border-dashed px-4 py-3 text-sm text-muted-foreground">
          Verify your student ID to join the feedback.
        </p>
      )}

      <div className="mt-5 flex flex-col gap-3">
        {comments.length === 0 ? (
          <p className="text-sm text-subtle">No feedback yet. Be the first.</p>
        ) : (
          comments.map((c) => (
            <article key={c.id} className="glass rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <Avatar mediaId={c.student.avatarMediaId} name={c.student.fullName} className="h-7 w-7 text-[10px]" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-medium">{c.student.fullName}</p>
                  <p className="font-mono text-[10px] text-subtle">
                    {c.student.matricNumber}
                  </p>
                </div>
                <span
                  suppressHydrationWarning
                  className="ml-auto font-mono text-[11px] text-subtle"
                >
                  {timeAgo(c.createdAt)}
                </span>
              </div>
              <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {c.body}
              </p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
