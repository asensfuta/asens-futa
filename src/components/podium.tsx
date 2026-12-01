import Link from "next/link";
import { ArrowUpRight, GithubLogo, Trophy } from "@phosphor-icons/react/ssr";
import type { RankedProject } from "@/lib/queries";
import { Avatar } from "./avatar";
import { UpvoteButton } from "./upvote-button";
import { cn } from "@/lib/utils";

type PodiumSlot = {
  rank: 1 | 2 | 3;
  metal: "gold" | "silver" | "bronze";
  metalBar: string;
  ringClass: string;
  pedestalHeight: string;
};

const SLOTS: PodiumSlot[] = [
  { rank: 2, metal: "silver", metalBar: "silver-metal", ringClass: "ring-silver", pedestalHeight: "h-24 sm:h-28" },
  { rank: 1, metal: "gold", metalBar: "gold-metal", ringClass: "ring-gold", pedestalHeight: "h-32 sm:h-40" },
  { rank: 3, metal: "bronze", metalBar: "bronze-metal", ringClass: "ring-bronze", pedestalHeight: "h-20 sm:h-24" },
];

export function Podium({
  top3,
  votingOpen = false,
  viewerId = null,
}: {
  top3: RankedProject[];
  votingOpen?: boolean;
  viewerId?: string | null;
}) {
  const byRank = new Map<number, RankedProject>();
  top3.slice(0, 3).forEach((p, i) => byRank.set(i + 1, p));

  return (
    <section aria-label="Top 3 podium" className="grid grid-cols-3 items-end gap-2 sm:gap-6">
      {SLOTS.map((slot) => {
        const project = byRank.get(slot.rank);
        const isOwn = project ? viewerId !== null && project.builder.id === viewerId : false;
        return (
          <div key={slot.rank} className="flex min-w-0 flex-col items-center">
            {project ? (
              <div className="mb-3 flex w-full flex-col items-center text-center">
                <Link
                  href={`/project/${project.slug}`}
                  className="flex w-full flex-col items-center transition-opacity hover:opacity-85"
                >
                  <Avatar
                    mediaId={project.builder.avatarMediaId}
                    name={project.builder.fullName}
                    className={cn(
                      "mb-3 h-16 w-16 border-2 bg-background text-lg font-medium sm:h-20 sm:w-20",
                      slot.rank === 1 && "h-20 w-20 sm:h-24 sm:w-24"
                    )}
                    ringClass={cn("ring-2 ring-offset-2 ring-offset-background", slot.ringClass)}
                  />
                  {slot.rank === 1 && (
                    <Trophy className="mb-1.5 h-4 w-4 text-gold" />
                  )}
                  <p className="line-clamp-1 w-full px-1 text-sm font-medium tracking-tight sm:text-base">
                    {project.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 w-full px-1 text-xs text-muted-foreground">
                    {project.builder.fullName}
                  </p>
                </Link>

                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
                  <UpvoteButton
                    projectId={project.id}
                    initialCount={project.voteCount}
                    initialVoted={project.hasVoted}
                    signedIn={viewerId !== null}
                    isOwn={isOwn}
                    votingOpen={votingOpen}
                    size="sm"
                  />
                  {project.demoUrl && (
                    <a
                      href={project.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${project.title} live demo`}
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
                      aria-label={`Open ${project.title} GitHub repository`}
                      title="GitHub repository"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
                    >
                      <GithubLogo className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="mb-3 flex h-16 flex-col items-center justify-center text-center sm:h-20">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-subtle">
                  Rank {slot.rank}
                </p>
                <p className="mt-1 line-clamp-2 px-2 text-[11px] text-subtle sm:text-xs">
                  Open seat this week
                </p>
              </div>
            )}

            <div className="w-full">
              <div className={cn("h-1.5 w-full rounded-full", slot.metalBar)} />
              <div
                className={cn(
                  "glass flex w-full items-start justify-center rounded-b-2xl rounded-t-md border-t-0",
                  slot.pedestalHeight
                )}
              >
                <span className="pt-2.5 font-mono text-xl font-medium text-subtle sm:text-2xl">
                  #{slot.rank}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function MonthlyTopCard({
  item,
}: {
  item: {
    month: number;
    year: number;
    builder: RankedProject["builder"];
    projectTitle: string;
    projectSlug: string;
    voteCount: number;
  };
}) {
  return (
    <Link
      href={`/project/${item.projectSlug}`}
      className="glass glass-lift flex items-center gap-3 rounded-2xl p-4"
    >
      <Avatar mediaId={item.builder.avatarMediaId} name={item.builder.fullName} className="h-10 w-10 text-sm" />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
          Top builder · {new Date(Date.UTC(item.year, item.month - 1, 1)).toLocaleDateString("en-NG", { month: "long", year: "numeric" })}
        </p>
        <p className="mt-0.5 truncate text-sm font-medium">{item.builder.fullName}</p>
        <p className="truncate text-xs text-muted-foreground">
          {item.projectTitle} · {item.voteCount} votes
        </p>
      </div>
      <Trophy className="h-4 w-4 shrink-0 text-gold" />
    </Link>
  );
}
