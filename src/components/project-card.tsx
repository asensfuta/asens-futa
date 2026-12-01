import Link from "next/link";
import { ArrowUpRight as ArrowUpRight, GithubLogo as GithubLogo } from "@phosphor-icons/react/ssr";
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
      <span className="font-mono text-xl font-medium tracking-tight text-subtle">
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
    <article className="glass glass-lift group relative flex flex-col gap-4 rounded-3xl p-4 sm:p-5">
      <div className="flex flex-row items-start gap-4 sm:items-center sm:gap-5">
        <span
          className={cn(
            "w-7 shrink-0 pt-0.5 text-center font-mono text-xl font-medium tabular-nums sm:pt-1",
            rank <= 3 ? "text-foreground" : "text-subtle"
          )}
        >
          {rank}
        </span>

        <Link
          href={`/project/${project.slug}`}
          className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-border transition-transform group-hover:scale-[1.03] sm:h-16 sm:w-16"
          aria-label={`Open ${project.title}`}
        >
          <Thumb project={project} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/project/${project.slug}`}
              className="truncate text-base font-medium tracking-tight transition-opacity hover:opacity-80 sm:text-lg"
            >
              {project.title}
            </Link>
            {showWinner && project.winnerCycleId && (
              <span className="rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-gold">
                Winner
              </span>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{project.tagline}</p>
          <TechPills tags={project.techStack} className="mt-2.5" max={4} />
        </div>

        <div className="ml-auto flex shrink-0 flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open live demo"
                title="Live demo"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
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
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
              >
                <GithubLogo className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <UpvoteButton
            projectId={project.id}
            initialCount={project.voteCount}
            initialVoted={project.hasVoted}
            signedIn={viewerId !== null}
            isOwn={isOwn}
            votingOpen={votingOpen}
            size="sm"
          />
        </div>
      </div>

      <Link
        href={`/builder/${project.builder.matricNumber.replaceAll("/", "-")}`}
        className="flex w-fit items-center gap-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <Avatar mediaId={project.builder.avatarMediaId} name={project.builder.fullName} className="h-6 w-6 text-[10px]" />
        <span className="font-medium">{project.builder.fullName}</span>
        <span className="hidden font-mono text-[11px] text-subtle md:inline">
          {project.builder.matricNumber}
          {project.builder.level ? ` · ${levelLabel(project.builder.level)}` : ""}
        </span>
      </Link>
    </article>
  );
}
