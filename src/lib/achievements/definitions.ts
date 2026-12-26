/**
 * Builder achievement definitions — the versioned catalog.
 *
 * Deterministic rules only: eligibility is derived from database records
 * (projects, cycles, Featured Picks, comments), never from AI. This module
 * is pure data — evaluation lives in ./evaluate.ts and persistence in
 * ./service.ts (later stage).
 *
 * Versioning contract: bumping `version` or editing title/description here
 * changes future displays and future awards ONLY. Rows in
 * BuilderAchievement snapshot title/description/version at award time and
 * are never rewritten, so historical awards survive definition changes.
 */

export type AchievementKey =
  | "first_launch"
  | "serial_builder"
  | "consistent_builder"
  | "building_streak"
  | "featured_builder"
  | "community_contributor";

export type AchievementDefinition = {
  key: AchievementKey;
  /** Snapshot-copied onto each award at award time. */
  title: string;
  description: string;
  /** Phosphor icon name used by achievement UI (resolved in components). */
  icon: string;
  /** Bump when the rule semantics/title change; snapshots freeze it. */
  version: number;
};

export const ACHIEVEMENT_DEFINITIONS: readonly AchievementDefinition[] = [
  {
    key: "first_launch",
    title: "First Launch",
    description: "Ship a first approved project to the Builder of the Week launchpad.",
    icon: "RocketLaunch",
    version: 1,
  },
  {
    key: "serial_builder",
    title: "Serial Builder",
    description: "Ship five different approved projects.",
    icon: "Rocket",
    version: 1,
  },
  {
    key: "consistent_builder",
    title: "Consistent Builder",
    description: "Participate in three different weekly competition cycles.",
    icon: "CalendarCheck",
    version: 1,
  },
  {
    key: "building_streak",
    title: "Building Streak",
    description: "Ship an approved project in four consecutive weekly cycles.",
    icon: "Flame",
    version: 1,
  },
  {
    key: "featured_builder",
    title: "Featured Builder",
    description: "Have a project selected as the AI Featured Pick of its week.",
    icon: "Sparkle",
    version: 1,
  },
  {
    key: "community_contributor",
    title: "Community Contributor",
    description: "Leave meaningful feedback on projects by three different builders.",
    icon: "ChatCircleText",
    version: 1,
  },
];

export const ACHIEVEMENT_DEFINITION_MAP: Record<AchievementKey, AchievementDefinition> =
  Object.fromEntries(ACHIEVEMENT_DEFINITIONS.map((d) => [d.key, d])) as Record<
    AchievementKey,
    AchievementDefinition
  >;

/** Rule thresholds — single place to tune without touching evaluation. */
export const ACHIEVEMENT_THRESHOLDS = {
  firstLaunchProjects: 1,
  serialBuilderProjects: 5,
  consistentBuilderCycles: 3,
  buildingStreakCycles: 4,
  /** Distinct other builders whose projects the student commented on. */
  communityContributorBuilders: 3,
  /**
   * Minimum trimmed comment length that counts as "meaningful" feedback.
   * Short reactions ("nice!", "+1") do not advance this achievement.
   */
  communityContributorMinCommentLength: 30,
} as const;
