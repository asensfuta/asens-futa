import Link from "next/link";
import { Sparkle } from "@phosphor-icons/react/ssr";
import type { PublishedFeaturedPick } from "@/lib/queries";
import { cycleLabel } from "@/lib/cycles";
import { FEATURED_RUBRIC, FEATURED_RUBRIC_TOTAL, MIN_FEATURED_SCORE } from "@/lib/ai";
import { Avatar } from "./avatar";
import { TechPills } from "./tech-pills";

/**
 * Public spotlight for the most recently released AI Featured Pick.
 * Released at the Monday 00:00 WAT rollover alongside the vote-crowned
 * Builder of the Week — always labelled as the AI pick so the two
 * honours are never confused. Renders nothing when no pick is published.
 */
export function FeaturedPickSpotlight({ pick }: { pick: PublishedFeaturedPick | null }) {
  if (!pick) return null;
  const { project } = pick;

  return (
    <section aria-label="AI Featured Pick" className="glass mb-10 rounded-3xl border-gold/30 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-gold">
          <Sparkle className="h-4 w-4" weight="fill" /> AI Featured Pick · {cycleLabel(pick.cycle)}
        </p>
        {pick.featuredScore !== null && (
          <span className="chip rounded-full px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
            Rubric score {Math.round(pick.featuredScore)}/100
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar
          name={project.builder.fullName}
          mediaId={project.builder.avatarMediaId}
          className="h-14 w-14 shrink-0 text-base"
        />
        <div className="min-w-0 flex-1">
          <Link
            href={`/project/${project.slug}`}
            className="font-display text-2xl font-bold tracking-tight transition-opacity hover:opacity-80"
          >
            {project.title}
          </Link>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {project.tagline}
          </p>
          {pick.featuredReason && (
            <p className="mt-3 border-l-2 border-gold/50 pl-3 text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Why it was picked: </span>
              {pick.featuredReason}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <Link
              href={`/builder/${project.builder.matricNumber.replaceAll("/", "-")}`}
              className="font-medium transition-opacity hover:opacity-80"
            >
              by {project.builder.fullName}
            </Link>
            <span className="font-mono text-subtle">{project.builder.matricNumber}</span>
          </div>
          {project.techStack.length > 0 && (
            <TechPills tags={project.techStack} className="mt-3" max={8} />
          )}
        </div>
      </div>

      <p className="mt-5 text-[11px] leading-relaxed text-subtle">
        Chosen by blinded AI judging at Monday 00:00 WAT — the judge never sees builder
        identities, votes, or links. Community votes still crown Builder of the Week.
      </p>
    </section>
  );
}

/**
 * Published rubric, rendered verbatim from the same FEATURED_RUBRIC
 * constant the judge prompt is built from — the public criteria cannot
 * drift from what is actually scored.
 */
export function FeaturedRubric() {
  return (
    <section aria-label="AI Featured Pick rubric" className="glass mt-16 rounded-3xl p-6 sm:p-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
        AI Featured Pick
      </p>
      <h2 className="font-display mt-2 text-xl font-bold tracking-tight sm:text-2xl">
        How the AI pick is chosen
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Every Monday at 00:00 WAT, as the week archives, an AI judge scores that
        week&apos;s approved launches against this rubric — blinded: no builder
        names, matric numbers, vote counts, or links. A pick is only released
        when the top score reaches {MIN_FEATURED_SCORE}/100; directorate admins
        can retract a pick afterwards. The community vote still crowns Builder
        of the Week.
      </p>

      <div className="mt-6 flex h-2 overflow-hidden rounded-full" aria-hidden="true">
        {FEATURED_RUBRIC.map((dim) => (
          <div
            key={dim.id}
            className="h-full bg-foreground/70 first:bg-gold"
            style={{ width: `${(dim.weight / FEATURED_RUBRIC_TOTAL) * 100}%` }}
          />
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {FEATURED_RUBRIC.map((dim) => (
          <div key={dim.id} className="rounded-2xl border border-border bg-muted/40 p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold">{dim.label}</p>
              <p className="font-mono text-xs tabular-nums text-muted-foreground">{dim.weight}%</p>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{dim.guidance}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
