import Link from "next/link";
import { ArrowUpRight, GithubLogo } from "@phosphor-icons/react/ssr";
import type { RankedProject } from "@/lib/queries";
import { Avatar } from "./avatar";
import { TechPills } from "./tech-pills";
import { UpvoteButton } from "./upvote-button";
import { cn, initialsOf, levelLabel } from "@/lib/utils";
import { mediaUrl } from "@/lib/media-url";

function Thumb({ project }: { project: RankedProject }) {
  const src = mediaUrl(project.thumbnailMediaId);
  if (src) {
    return (
      <img
        src={src}
        alt={`${project.title} thumbnail`}
        className="h-full w-full object-cover"
      />
    );
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-muted">
      <span className="font-display text-lg font-bold tracking-tight text-subtle">
        {initialsOf(project.title).slice(0, 2)}
      </span>
    </div>
  );
}

export function ProjectCard({
  project,
  rank,
  votingOpen,
  viewerId,
  showWinner = false,
}: {
  project: RankedProject;
  rank: number;
  votingOpen: boolean;
  viewerId: string | null;
  showWinner?: boolean;
}) {
  const isOwn = viewerId !== null && project.builder.id === viewerId;

  return (
    <article className="glass glass-lift group relative flex flex-col gap-3.5 rounded-3xl p-4 sm:p-5">
      <div className="flex flex-row items-start gap-3.5 sm:items-center sm:gap-5">
        {rank > 0 && (
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-semibold tabular-nums",
              rank === 1
                ? "bg-gold/15 text-gold"
                : rank <= 3
                  ? "bg-muted text-foreground"
                  : "text-subtle"
            )}
          >
            {rank}
          </span>
        )}

        <Link
          href={`/project/${project.slug}`}
          className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-border transition-transform group-hover:scale-[1.03] sm:h-20 sm:w-20"
          aria-label={`Open ${project.title}`}
        >
          <Thumb project={project} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/project/${project.slug}`}
              className="font-display truncate text-base font-bold tracking-tight transition-opacity hover:opacity-80 sm:text-lg"
            >
              {project.title}
            </Link>
            {showWinner && project.winnerCycleId && (
              <span className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-gold">
                Winner
              </span>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{project.tagline}</p>
          <TechPills tags={project.techStack} className="mt-2.5" max={4} />
        </div>

        <div className="ml-auto flex shrink-0 flex-col items-end gap-2">
          <UpvoteButton
            projectId={project.id}
            initialCount={project.voteCount}
            initialVoted={project.hasVoted}
            signedIn={viewerId !== null}
            isOwn={isOwn}
            votingOpen={votingOpen}
            size="sm"
          />
          <div className="flex items-center gap-1.5">
            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open live demo"
                title="Live demo"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open GitHub repository"
                title="GitHub repository"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
              >
                <GithubLogo className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border/60 pt-3">
        <Link
          href={`/builder/${project.builder.matricNumber.replaceAll("/", "-")}`}
          className="flex w-fit items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
        >
          <Avatar mediaId={project.builder.avatarMediaId} name={project.builder.fullName} className="h-6 w-6 text-[10px]" />
          <span className="font-medium">{project.builder.fullName}</span>
          {project.builder.level && (
            <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-subtle">
              {levelLabel(project.builder.level)}
            </span>
          )}
        </Link>

        <Link
          href={`/project/${project.slug}`}
          className="font-mono text-[11px] text-subtle transition-colors hover:text-foreground"
        >
          View details
        </Link>
      </div>
    </article>
  );
}
