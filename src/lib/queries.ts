import { db } from "./db";
import type { Prisma } from "@prisma/client";

export type RankedProject = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  track: string | null;
  techStack: string[];
  demoUrl: string | null;
  repoUrl: string | null;
  thumbnailMediaId: string | null;
  screenshotIds: string[];
  createdAt: Date;
  disqualified: boolean;
  voteCount: number;
  hasVoted: boolean;
  builder: {
    id: string;
    fullName: string;
    matricNumber: string;
    level: string | null;
    avatarMediaId: string | null;
  };
  cycle: {
    id: string;
    weekNumber: number;
    month: number;
    year: number;
    status: "ACTIVE" | "ARCHIVED";
    startDate: Date;
    endDate: Date;
  };
  winnerCycleId?: string;
};

const projectInclude = {
  builder: {
    select: {
      id: true, fullName: true, matricNumber: true,
      level: true, avatarMediaId: true,
    },
  },
  cycle: {
    select: {
      id: true, weekNumber: true, month: true, year: true,
      status: true, startDate: true, endDate: true,
    },
  },
} satisfies Prisma.ProjectInclude;

type RawProject = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>;

export function decorateProjects(
  raw: RawProject[],
  viewerId: string | null,
  winnerProjectIds: Set<string> = new Set()
): RankedProject[] {
  return raw
    .map((p) => ({
      ...p,
      voteCount: p.votes.length,
      hasVoted: viewerId ? p.votes.some((v) => v.studentId === viewerId) : false,
      winnerCycleId: winnerProjectIds.has(p.id) ? p.cycle.id : undefined,
    }))
    .sort((a, b) => b.voteCount - a.voteCount || a.createdAt.getTime() - b.createdAt.getTime());
}

/** Ranked projects of one cycle, decorated with vote metadata for the viewer. */
export async function getRankedProjectsForCycle(
  cycleId: string,
  viewerId: string | null
): Promise<RankedProject[]> {
  const raw = await db.project.findMany({
    where: { cycleId, approved: true, disqualified: false },
    include: { ...projectInclude, votes: { select: { studentId: true } } },
  });
  return decorateProjects(raw, viewerId);
}

/** Ranked projects across all cycles in a given month/year. */
export async function getMonthlyLeaderboardProjects(
  month: number,
  year: number,
  viewerId: string | null
): Promise<RankedProject[]> {
  const raw = await db.project.findMany({
    where: {
      approved: true,
      disqualified: false,
      cycle: { month, year },
    },
    include: { ...projectInclude, votes: { select: { studentId: true } } },
  });
  return decorateProjects(raw, viewerId);
}

/**
 * All projects of a builder across every week (portfolio grid).
 * Unapproved submissions stay hidden from the public — only the builder
 * themselves and admins pass `canSeeUnapproved`.
 */
export async function getProjectsByBuilder(
  builderId: string,
  viewerId: string | null,
  canSeeUnapproved = false
): Promise<RankedProject[]> {
  const raw = await db.project.findMany({
    where: {
      builderId,
      disqualified: false,
      ...(canSeeUnapproved ? {} : { approved: true }),
    },
    include: { ...projectInclude, votes: { select: { studentId: true } } },
  });
  const badges = await db.winnerBadge.findMany({
    where: { studentId: builderId },
    select: { projectId: true },
  });
  const winnerIds = new Set(badges.map((b) => b.projectId));
  return decorateProjects(raw, viewerId, winnerIds);
}

export type ArchiveFilters = {
  month?: number;
  year?: number;
  week?: number;
  winnersOnly?: boolean;
  tech?: string;
  track?: string;
};

/** Archived weeks with optional filters; sorted most recent first. */
export async function getArchivedProjects(
  filters: ArchiveFilters,
  viewerId: string | null
): Promise<{ projects: RankedProject[]; cycles: Array<{ id: string; weekNumber: number; month: number; year: number }> }> {
  const cycles = await db.cycle.findMany({
    where: {
      status: "ARCHIVED",
      ...(filters.month ? { month: filters.month } : {}),
      ...(filters.year ? { year: filters.year } : {}),
      ...(filters.week ? { weekNumber: filters.week } : {}),
    },
    orderBy: { startDate: "desc" },
  });
  if (cycles.length === 0) return { projects: [], cycles: [] };

  const badges = await db.winnerBadge.findMany({
    where: { cycleId: { in: cycles.map((c) => c.id) } },
    select: { projectId: true },
  });
  const winnerIds = new Set(badges.map((b) => b.projectId));

  const raw = await db.project.findMany({
    where: { cycleId: { in: cycles.map((c) => c.id) }, approved: true, disqualified: false },
    include: { ...projectInclude, votes: { select: { studentId: true } } },
  });

  let projects = decorateProjects(raw, viewerId, winnerIds);
  if (filters.winnersOnly) {
    projects = projects.filter((p) => winnerIds.has(p.id));
  }
  if (filters.tech) {
    const t = filters.tech.toLowerCase();
    projects = projects.filter((p) =>
      p.techStack.some((s) => s.toLowerCase().includes(t))
    );
  }
  if (filters.track) {
    const tr = filters.track.toUpperCase();
    projects = projects.filter((p) => p.track === tr);
  }
  return { projects, cycles };
}

export type RecentWinnerEntry = {
  id: string;
  awardedAt: Date;
  cycle: {
    id: string;
    weekNumber: number;
    month: number;
    year: number;
    startDate: Date;
  };
  project: {
    id: string;
    slug: string;
    title: string;
    tagline: string;
    track: string | null;
    thumbnailMediaId: string | null;
  };
  student: {
    id: string;
    fullName: string;
    matricNumber: string;
    level: string | null;
    avatarMediaId: string | null;
  };
};

export async function getPendingProjects(): Promise<RankedProject[]> {
  const raw = await db.project.findMany({
    where: { approved: false, disqualified: false },
    orderBy: { createdAt: "desc" },
    include: { ...projectInclude, votes: { select: { studentId: true } } },
  });
  return decorateProjects(raw, null);
}

export type AdminProjectEntry = RankedProject & { approved: boolean };

export async function getAllProjectsForAdmin(): Promise<AdminProjectEntry[]> {
  const raw = await db.project.findMany({
    orderBy: { createdAt: "desc" },
    include: { ...projectInclude, votes: { select: { studentId: true } } },
  });
  return raw.map((p) => ({
    ...p,
    approved: p.approved,
    voteCount: p.votes.length,
    hasVoted: false,
  }));
}

export type AdminStudentEntry = {
  id: string;
  fullName: string;
  matricNumber: string;
  level: string | null;
  avatarMediaId: string | null;
  isAdmin: boolean;
  hasPassword: boolean;
  createdAt: Date;
  projectCount: number;
  voteCount: number;
};

export async function getAllStudentsForAdmin(): Promise<AdminStudentEntry[]> {
  const rows = await db.student.findMany({
    orderBy: [{ level: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      fullName: true,
      matricNumber: true,
      level: true,
      avatarMediaId: true,
      isAdmin: true,
      passwordHash: true,
      createdAt: true,
      _count: { select: { projects: true, votes: true } },
    },
  });
  return rows.map((s) => ({
    id: s.id,
    fullName: s.fullName,
    matricNumber: s.matricNumber,
    level: s.level,
    avatarMediaId: s.avatarMediaId,
    isAdmin: s.isAdmin,
    hasPassword: Boolean(s.passwordHash),
    createdAt: s.createdAt,
    projectCount: s._count.projects,
    voteCount: s._count.votes,
  }));
}

export type PublishedFeaturedPick = {
  cycleId: string;
  featuredAt: Date | null;
  featuredScore: number | null;
  featuredReason: string | null;
  cycle: {
    month: number;
    year: number;
    weekNumber: number;
    startDate: Date;
    endDate: Date;
  };
  project: {
    id: string;
    slug: string;
    title: string;
    tagline: string;
    track: string | null;
    techStack: string[];
    thumbnailMediaId: string | null;
    builder: {
      id: string;
      fullName: string;
      matricNumber: string;
      level: string | null;
      avatarMediaId: string | null;
    };
  };
};

/**
 * Most recently released AI Featured Pick (Monday 00:00 WAT rollover),
 * or null when none is currently published. Retracted picks and picks
 * whose project was later unapproved/disqualified never surface.
 */
export async function getPublishedFeaturedPick(): Promise<PublishedFeaturedPick | null> {
  const cycle = await db.cycle.findFirst({
    where: {
      featuredStatus: "PUBLISHED",
      featuredProject: { approved: true, disqualified: false },
    },
    orderBy: [{ featuredAt: "desc" }, { endDate: "desc" }],
    select: {
      id: true,
      month: true,
      year: true,
      weekNumber: true,
      startDate: true,
      endDate: true,
      featuredAt: true,
      featuredScore: true,
      featuredReason: true,
      featuredProject: {
        select: {
          id: true,
          slug: true,
          title: true,
          tagline: true,
          track: true,
          techStack: true,
          thumbnailMediaId: true,
          builder: {
            select: {
              id: true,
              fullName: true,
              matricNumber: true,
              level: true,
              avatarMediaId: true,
            },
          },
        },
      },
    },
  });
  if (!cycle?.featuredProject) return null;
  const { featuredProject: project, ...cycleFields } = cycle;
  return {
    cycleId: cycle.id,
    featuredAt: cycleFields.featuredAt,
    featuredScore: cycleFields.featuredScore,
    featuredReason: cycleFields.featuredReason,
    cycle: {
      month: cycleFields.month,
      year: cycleFields.year,
      weekNumber: cycleFields.weekNumber,
      startDate: cycleFields.startDate,
      endDate: cycleFields.endDate,
    },
    project,
  };
}

/** Most recent crowned weekly winners for spotlight strips. */
export async function getRecentWinners(limit = 3): Promise<RecentWinnerEntry[]> {
  return await db.winnerBadge.findMany({
    take: limit,
    orderBy: { awardedAt: "desc" },
    select: {
      id: true,
      awardedAt: true,
      cycle: {
        select: { id: true, weekNumber: true, month: true, year: true, startDate: true },
      },
      project: {
        select: {
          id: true,
          slug: true,
          title: true,
          tagline: true,
          track: true,
          thumbnailMediaId: true,
        },
      },
      student: {
        select: {
          id: true,
          fullName: true,
          matricNumber: true,
          level: true,
          avatarMediaId: true,
        },
      },
    },
  });
}

/** Top builder of each month, based on that month's highest-voted project. */
export async function getMonthlyTopBuilders(): Promise<
  Array<{
    month: number;
    year: number;
    builder: RankedProject["builder"];
    projectTitle: string;
    projectSlug: string;
    voteCount: number;
  }>
> {
  const cycles = await db.cycle.findMany({
    where: { status: "ARCHIVED" },
    orderBy: { startDate: "desc" },
  });
  if (cycles.length === 0) return [];

  const raw = await db.project.findMany({
    where: { cycleId: { in: cycles.map((c) => c.id) }, approved: true, disqualified: false },
    include: { ...projectInclude, votes: { select: { studentId: true } } },
  });
  const decorated = decorateProjects(raw, null);

  const byMonth = new Map<string, RankedProject>();
  for (const p of decorated) {
    const key = `${p.cycle.year}-${p.cycle.month}`;
    const current = byMonth.get(key);
    if (!current || p.voteCount > current.voteCount) byMonth.set(key, p);
  }
  return Array.from(byMonth.values())
    .sort((a, b) => b.cycle.year - a.cycle.year || b.cycle.month - a.cycle.month)
    .map((p) => ({
      month: p.cycle.month,
      year: p.cycle.year,
      builder: p.builder,
      projectTitle: p.title,
      projectSlug: p.slug,
      voteCount: p.voteCount,
    }));
}

/** Distinct archive metadata for filter dropdowns. */
export async function getArchiveFacets() {
  const cycles = await db.cycle.findMany({
    where: { status: "ARCHIVED" },
    orderBy: { startDate: "desc" },
    select: { month: true, year: true, weekNumber: true },
  });
  const years = Array.from(new Set(cycles.map((c) => c.year))).sort((a, b) => b - a);
  const months = Array.from(new Set(cycles.map((c) => c.month))).sort((a, b) => a - b);
  const weeks = Array.from(new Set(cycles.map((c) => c.weekNumber))).sort((a, b) => b - a);
  const projects = await db.project.findMany({
    where: {
      cycle: { status: "ARCHIVED" },
      approved: true,
      disqualified: false,
    },
    select: { techStack: true },
  });
  const techs = Array.from(
    new Set(projects.flatMap((p) => p.techStack))
  ).sort((a, b) => a.localeCompare(b));
  return { years, months, weeks, techs };
}

export async function getWinnerBadgesFor(studentId: string) {
  return await db.winnerBadge.findMany({
    where: { studentId },
    include: { cycle: true, project: { select: { title: true, slug: true } } },
    orderBy: { awardedAt: "desc" },
  });
}

export type BuilderAchievementEntry = {
  achievementKey: string;
  title: string;
  description: string;
  awardedAt: Date;
  qualifiedAt: Date;
};

/** Persisted achievement awards for one builder, most recent first. */
export async function getAchievementsForBuilder(
  studentId: string
): Promise<BuilderAchievementEntry[]> {
  return await db.builderAchievement.findMany({
    where: { studentId },
    select: {
      achievementKey: true,
      title: true,
      description: true,
      awardedAt: true,
      qualifiedAt: true,
    },
    orderBy: { awardedAt: "desc" },
  });
}

export type BuilderFeedbackEntry = {
  projectId: string;
  projectTitle: string;
  projectSlug: string;
  cycleId: string;
  cycleLabel: string;
  status: "PENDING" | "GENERATING" | "COMPLETED" | "FAILED";
  rubricTotal: number | null;
  generatedAt: Date | null;
};

/**
 * Feedback history for the authenticated dashboard: reports owned by
 * this builder, newest cycle first. Status-only summary — detailed
 * content stays behind the authorized project feedback endpoint/panel.
 */
export async function getFeedbackForBuilder(
  studentId: string
): Promise<BuilderFeedbackEntry[]> {
  const rows = await db.weeklyFeedbackReport.findMany({
    where: { builderId: studentId },
    orderBy: { generatedAt: "desc" },
    select: {
      projectId: true,
      cycleId: true,
      status: true,
      rubricTotal: true,
      generatedAt: true,
      project: { select: { title: true, slug: true } },
      cycle: { select: { month: true, year: true } },
    },
  });
  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return rows.map((r) => ({
    projectId: r.projectId,
    projectTitle: r.project.title,
    projectSlug: r.project.slug,
    cycleId: r.cycleId,
    cycleLabel: `${MONTHS[r.cycle.month - 1] ?? ""} ${r.cycle.year}`,
    status: r.status,
    rubricTotal: r.rubricTotal,
    generatedAt: r.generatedAt,
  }));
}

export type BuilderDirectoryEntry = {
  id: string;
  fullName: string;
  matricNumber: string;
  level: string | null;
  bio: string | null;
  avatarMediaId: string | null;
  githubUsername: string | null;
  techStack: string[];
  launches: number;
  totalUpvotes: number;
  wins: number;
  shipStreak: number;
};

/** All verified builders with aggregated wins, upvotes, launches, and ship streaks. */
export async function getBuildersDirectory(): Promise<BuilderDirectoryEntry[]> {
  const [students, cycles] = await Promise.all([
    db.student.findMany({
      select: {
        id: true,
        fullName: true,
        matricNumber: true,
        level: true,
        bio: true,
        avatarMediaId: true,
        githubUsername: true,
        techStack: true,
        projects: {
          where: { approved: true, disqualified: false },
          select: {
            cycleId: true,
            _count: { select: { votes: true } },
          },
        },
        _count: { select: { wins: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    db.cycle.findMany({
      orderBy: { startDate: "desc" },
      select: { id: true },
    }),
  ]);

  const cycleOrder = cycles.map((c) => c.id);

  return students.map((s) => {
    const shippedCycles = new Set(s.projects.map((p) => p.cycleId));
    const totalUpvotes = s.projects.reduce((sum, p) => sum + p._count.votes, 0);

    // Compute current ship streak (allowing the latest/active cycle to be unshipped yet)
    let shipStreak = 0;
    let started = false;
    for (let i = 0; i < cycleOrder.length; i++) {
      const cid = cycleOrder[i];
      if (shippedCycles.has(cid)) {
        started = true;
        shipStreak += 1;
      } else if (i === 0 && !started) {
        // Active week hasn't been shipped to yet; check streak from previous week
        continue;
      } else {
        break;
      }
    }

    return {
      id: s.id,
      fullName: s.fullName,
      matricNumber: s.matricNumber,
      level: s.level,
      bio: s.bio,
      avatarMediaId: s.avatarMediaId,
      githubUsername: s.githubUsername,
      techStack: s.techStack,
      launches: s.projects.length,
      totalUpvotes,
      wins: s._count.wins,
      shipStreak,
    };
  });
}
