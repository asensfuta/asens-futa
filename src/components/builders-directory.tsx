"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  Flame,
  MagnifyingGlass,
  SealCheck,
  Trophy,
  X,
} from "@phosphor-icons/react/ssr";
import type { BuilderDirectoryEntry } from "@/lib/queries";
import { Avatar } from "./avatar";
import { TechPills } from "./tech-pills";
import { cn, levelLabel } from "@/lib/utils";

const LEVELS = ["100", "200", "300", "400", "500"] as const;
type SortKey = "wins" | "upvotes" | "streak";

export function BuildersDirectory({
  builders,
}: {
  builders: BuilderDirectoryEntry[];
}) {
  const [level, setLevel] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("wins");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = builders.filter((b) => {
      if (level && b.level !== level) return false;
      if (q) {
        const matchName = b.fullName.toLowerCase().includes(q);
        const matchMatric = b.matricNumber.toLowerCase().includes(q);
        const matchTech = b.techStack.some((t) => t.toLowerCase().includes(q));
        if (!matchName && !matchMatric && !matchTech) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "wins") {
        return (
          b.wins - a.wins ||
          b.totalUpvotes - a.totalUpvotes ||
          b.shipStreak - a.shipStreak ||
          a.fullName.localeCompare(b.fullName)
        );
      }
      if (sortBy === "upvotes") {
        return (
          b.totalUpvotes - a.totalUpvotes ||
          b.wins - a.wins ||
          b.launches - a.launches ||
          a.fullName.localeCompare(b.fullName)
        );
      }
      return (
        b.shipStreak - a.shipStreak ||
        b.launches - a.launches ||
        b.totalUpvotes - a.totalUpvotes ||
        a.fullName.localeCompare(b.fullName)
      );
    });
  }, [builders, level, query, sortBy]);

  return (
    <div className="flex flex-col gap-6">
      {/* Controls */}
      <div className="glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <MagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, matric, or stack..."
            className="frost-pill w-full !pl-10 !pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-1 self-start rounded-full border border-border p-0.5 sm:self-auto">
          <button
            type="button"
            onClick={() => setSortBy("wins")}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              sortBy === "wins"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Trophy className="h-3.5 w-3.5" /> Wins
          </button>
          <button
            type="button"
            onClick={() => setSortBy("upvotes")}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              sortBy === "upvotes"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <ArrowUp className="h-3.5 w-3.5" /> Upvotes
          </button>
          <button
            type="button"
            onClick={() => setSortBy("streak")}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              sortBy === "streak"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Flame className="h-3.5 w-3.5" /> Streak
          </button>
        </div>
      </div>

      {/* Level filter pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setLevel(null)}
          className={cn(
            "rounded-full px-3 py-1 font-mono text-[11px] transition-colors",
            level === null
              ? "bg-foreground text-background"
              : "glass border border-border text-muted-foreground hover:text-foreground"
          )}
        >
          All levels
        </button>
        {LEVELS.map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setLevel(level === lvl ? null : lvl)}
            className={cn(
              "rounded-full px-3 py-1 font-mono text-[11px] transition-colors",
              level === lvl
                ? "bg-foreground text-background"
                : "glass border border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {lvl}L
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass flex flex-col items-center gap-2 rounded-3xl border-dashed px-6 py-14 text-center">
          <p className="text-sm font-medium">No builders match those filters</p>
          <button
            type="button"
            onClick={() => {
              setLevel(null);
              setQuery("");
            }}
            className="glass-btn mt-1 rounded-full px-4 py-1.5 text-xs font-medium"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b, idx) => (
            <Link
              key={b.id}
              href={`/builder/${b.matricNumber.replaceAll("/", "-")}`}
              className="glass glass-lift flex flex-col justify-between gap-4 rounded-3xl p-5"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <Avatar
                    mediaId={b.avatarMediaId}
                    name={b.fullName}
                    className="h-12 w-12 text-base"
                    ringClass={
                      b.wins > 0
                        ? "ring-2 ring-gold ring-offset-2 ring-offset-background"
                        : undefined
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-base font-medium tracking-tight">
                        {b.fullName}
                      </p>
                      <span className="font-mono text-xs text-subtle">#{idx + 1}</span>
                    </div>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                      <SealCheck className="h-3.5 w-3.5 text-foreground" />
                      {b.matricNumber}
                    </p>
                    {b.level && (
                      <p className="mt-0.5 text-xs text-subtle">{levelLabel(b.level)}</p>
                    )}
                  </div>
                </div>

                {b.bio && (
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {b.bio}
                  </p>
                )}

                {b.techStack.length > 0 && (
                  <TechPills tags={b.techStack} className="mt-3" max={4} />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
                <div>
                  <p className="font-mono text-sm font-medium tabular-nums">
                    {b.wins}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                    Wins
                  </p>
                </div>
                <div>
                  <p className="font-mono text-sm font-medium tabular-nums">
                    {b.totalUpvotes}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                    Upvotes
                  </p>
                </div>
                <div>
                  <p className="font-mono text-sm font-medium tabular-nums">
                    {b.shipStreak}w
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                    Streak
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
