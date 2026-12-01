"use client";

import { useMemo, useState } from "react";
import { ArrowUp, Clock, Funnel, X } from "@phosphor-icons/react/ssr";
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
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"upvotes" | "newest">("upvotes");

  // Compute rank map by upvotes (canonical rank)
  const rankById = useMemo(() => {
    const map = new Map<string, number>();
    projects.forEach((p, idx) => map.set(p.id, idx + 1));
    return map;
  }, [projects]);

  // Top tech tags from active projects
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
    const list = projects.filter((p) => {
      if (selectedLevel && p.builder.level !== selectedLevel) return false;
      if (selectedTech && !p.techStack.some((t) => t.toLowerCase() === selectedTech.toLowerCase())) {
        return false;
      }
      return true;
    });

    if (sortBy === "newest") {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return list;
  }, [projects, selectedLevel, selectedTech, sortBy]);

  const hasFilters = Boolean(selectedLevel || selectedTech);

  return (
    <div className="flex flex-col gap-5">
      {/* Filter & sort bar */}
      <div className="glass flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
            <Funnel className="h-3 w-3" /> Level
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
        </div>

        {/* Sort toggle */}
        <div className="flex items-center gap-1 self-start rounded-full border border-border p-0.5 sm:self-auto">
          <button
            type="button"
            onClick={() => setSortBy("upvotes")}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors",
              sortBy === "upvotes"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <ArrowUp className="h-3 w-3" /> Most Upvoted
          </button>
          <button
            type="button"
            onClick={() => setSortBy("newest")}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors",
              sortBy === "newest"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Clock className="h-3 w-3" /> Newest
          </button>
        </div>
      </div>

      {/* Tech stack quick pills */}
      {techOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
            Stack:
          </span>
          {techOptions.map((tech) => (
            <button
              key={tech}
              type="button"
              onClick={() => setSelectedTech(selectedTech === tech ? null : tech)}
              className={cn(
                "rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors",
                selectedTech === tech
                  ? "bg-foreground text-background"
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
                setSelectedLevel(null);
                setSelectedTech(null);
              }}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] text-subtle transition-colors hover:text-foreground"
            >
              <X className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="glass flex flex-col items-center gap-2 rounded-3xl border-dashed px-6 py-12 text-center">
          <p className="text-sm font-medium">No builds match those filters</p>
          <button
            type="button"
            onClick={() => {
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
