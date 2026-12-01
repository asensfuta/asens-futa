"use client";

import { useMemo, useState } from "react";
import { ArrowUp, Clock, Funnel, MagnifyingGlass, X } from "@phosphor-icons/react/ssr";
import type { RankedProject } from "@/lib/queries";
import { ProjectCard } from "./project-card";
import { cn } from "@/lib/utils";

const LEVELS = ["100", "200", "300", "400", "500"] as const;

export function LaunchFeed({
  projects,
  votingOpen,
  viewerId,
}: {
  projects: RankedProject[];
  votingOpen: boolean;
  viewerId: string | null;
}) {
  const [query, setQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"upvotes" | "newest">("upvotes");

  const rankById = useMemo(() => {
    const map = new Map<string, number>();
    projects.forEach((p, idx) => map.set(p.id, idx + 1));
    return map;
  }, [projects]);

  const techOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      for (const tag of p.techStack) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (selectedLevel && p.builder.level !== selectedLevel) return false;
      if (selectedTech && !p.techStack.some((t) => t.toLowerCase() === selectedTech.toLowerCase())) {
        return false;
      }
      if (q) {
        const hit =
          p.title.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.builder.fullName.toLowerCase().includes(q) ||
          p.techStack.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    if (sortBy === "newest") {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return list;
  }, [projects, query, selectedLevel, selectedTech, sortBy]);

  const hasFilters = Boolean(query.trim() || selectedLevel || selectedTech);

  return (
    <div className="flex flex-col gap-4">
      {/* Search + Sort bar */}
      <div className="glass flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <MagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search builds, stacks, or builders..."
            className="frost-pill w-full !py-2 !pl-10 !pr-9"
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

        <div className="flex items-center gap-1 self-start rounded-full border border-border p-0.5 sm:self-auto">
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
            <ArrowUp className="h-3 w-3" /> Top
          </button>
          <button
            type="button"
            onClick={() => setSortBy("newest")}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              sortBy === "newest"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Clock className="h-3 w-3" /> Newest
          </button>
        </div>
      </div>

      {/* Level + Tech pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
          <Funnel className="h-3 w-3" /> Filter:
        </span>
        <button
          type="button"
          onClick={() => setSelectedLevel(null)}
          className={cn(
            "rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors",
            selectedLevel === null
              ? "bg-foreground text-background"
              : "border border-border text-muted-foreground hover:text-foreground"
          )}
        >
          All
        </button>
        {LEVELS.map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setSelectedLevel(selectedLevel === lvl ? null : lvl)}
            className={cn(
              "rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors",
              selectedLevel === lvl
                ? "bg-foreground text-background"
                : "border border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {lvl}L
          </button>
        ))}

        {techOptions.map((tech) => (
          <button
            key={tech}
            type="button"
            onClick={() => setSelectedTech(selectedTech === tech ? null : tech)}
            className={cn(
              "rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors",
              selectedTech === tech
                ? "bg-accent text-accent-foreground"
                : "glass border border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {tech}
          </button>
        ))}

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedLevel(null);
              setSelectedTech(null);
            }}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] text-subtle transition-colors hover:text-foreground"
          >
            <X className="h-3 w-3" /> Clear
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="glass flex flex-col items-center gap-2 rounded-3xl border-dashed px-6 py-12 text-center">
          <p className="text-sm font-medium">No builds match those filters</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedLevel(null);
              setSelectedTech(null);
            }}
            className="glass-btn mt-1 rounded-full px-4 py-1.5 text-xs font-medium"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              rank={rankById.get(project.id) ?? 1}
              votingOpen={votingOpen}
              viewerId={viewerId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
