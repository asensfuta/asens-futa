import {
  CalendarCheck,
  ChatCircleText,
  Flame,
  Lock,
  Medal,
  Rocket,
  RocketLaunch,
  Sparkle,
} from "@phosphor-icons/react/ssr";
import type { BuilderAchievementEntry } from "@/lib/queries";
import { ACHIEVEMENT_DEFINITIONS, type AchievementKey } from "@/lib/achievements/definitions";
import { formatDate } from "@/lib/utils";

const ICONS: Record<string, typeof Medal> = {
  RocketLaunch,
  Rocket,
  CalendarCheck,
  Flame,
  Sparkle,
  ChatCircleText,
};

function isAchievementKey(key: string): key is AchievementKey {
  return ACHIEVEMENT_DEFINITIONS.some((d) => d.key === key);
}

/**
 * Achievement showcase for builder profiles and the authenticated
 * dashboard section.
 *
 * Earned achievements always render from their persisted snapshot rows
 * (title/description frozen at award time) — definition edits never
 * rewrite them. Unearned definitions appear locked only when
 * `showUnearned` is set (owner/admin views); the public profile shows
 * earned awards only, following the project page's privacy pattern.
 */
export function AchievementShowcase({
  earned,
  showUnearned = false,
  heading = "Achievements",
}: {
  earned: BuilderAchievementEntry[];
  showUnearned?: boolean;
  heading?: string;
}) {
  const earnedByKey = new Map(earned.map((a) => [a.achievementKey, a]));
  const definitions = ACHIEVEMENT_DEFINITIONS.filter(
    (d) => showUnearned || earnedByKey.has(d.key)
  );

  // Awards whose definition was later removed from the catalog still
  // deserve display (snapshots preserve them); render them after the
  // catalog entries.
  const legacy = earned.filter((a) => !isAchievementKey(a.achievementKey));

  if (definitions.length === 0 && legacy.length === 0) return null;

  const renderEarned = (key: string, title: string, description: string, awardedAt: Date) => {
    const Icon = ICONS[key] ?? Medal;
    return (
      <div key={key} className="glass glass-lift rounded-2xl border-gold/30 p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
            <Icon className="h-5 w-5" weight="fill" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
            <p suppressHydrationWarning className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
              Earned {formatDate(awardedAt)}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section aria-label={heading} className="mt-10">
      <h2 className="font-display flex items-center gap-2 text-lg font-medium tracking-tight">
        <Medal className="h-5 w-5 text-gold" weight="fill" /> {heading}
        <span className="font-mono text-[11px] font-normal text-subtle">
          {earned.length} earned
        </span>
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {definitions.map((def) => {
          const award = earnedByKey.get(def.key);
          if (award) {
            return renderEarned(def.key, award.title, award.description, award.awardedAt);
          }
          const Icon = ICONS[def.key] ?? Medal;
          return (
            <div
              key={def.key}
              className="glass rounded-2xl border-dashed p-4 opacity-70"
              aria-label={`${def.title}: not yet earned`}
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-subtle">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                    {def.title}
                    <Lock className="h-3 w-3" aria-hidden="true" />
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{def.description}</p>
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">
                    Not yet earned
                  </p>
                </div>
              </div>
            </div>
          );
        })}
        {legacy.map((a) => renderEarned(a.achievementKey, a.title, a.description, a.awardedAt))}
      </div>
    </section>
  );
}

/** Compact earned-count chip for profile headers/dashboards. */
export function AchievementCount({ earned }: { earned: BuilderAchievementEntry[] }) {
  if (earned.length === 0) return null;
  return (
    <span
      className="chip glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-gold"
      aria-label={`${earned.length} achievements earned`}
    >
      <Medal className="h-3.5 w-3.5" weight="fill" />
      {earned.length} {earned.length === 1 ? "achievement" : "achievements"}
    </span>
  );
}
