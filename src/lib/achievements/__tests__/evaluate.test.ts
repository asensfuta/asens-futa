import { describe, expect, test } from "bun:test";
import {
  evaluateAchievements,
  type AchievementFacts,
  type AchievementProjectFact,
} from "../evaluate";
import { ACHIEVEMENT_DEFINITION_MAP } from "../definitions";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const MONDAY = new Date("2026-01-05T00:00:00+01:00").getTime(); // a Monday in WAT terms

const cycleStart = (n: number) => new Date(MONDAY + n * WEEK);
let seq = 0;
function project(cycle: number, dayOffset = 1): AchievementProjectFact {
  seq += 1;
  return {
    id: `p${seq}`,
    cycleId: `c${cycle}`,
    cycleStartAt: cycleStart(cycle),
    createdAt: new Date(MONDAY + cycle * WEEK + dayOffset * 86400000),
  };
}
function facts(partial: Partial<AchievementFacts>): AchievementFacts {
  return { studentId: "s1", projects: [], featuredPicks: [], comments: [], ...partial };
}
const keys = (f: AchievementFacts) => evaluateAchievements(f).map((a) => a.key);

describe("project-count achievements", () => {
  test("no projects earns nothing", () => {
    expect(evaluateAchievements(facts({}))).toEqual([]);
  });

  test("first approved project earns first_launch at its creation instant", () => {
    const p = project(0);
    const earned = evaluateAchievements(facts({ projects: [p] }));
    expect(earned).toHaveLength(1);
    expect(earned[0].key).toBe("first_launch");
    expect(earned[0].qualifiedAt.getTime()).toBe(p.createdAt.getTime());
    expect(earned[0].metrics.projects).toBe(1);
  });

  test("evaluation is order-independent (historical backfill safety)", () => {
    const ps = [project(2), project(0), project(1)];
    expect(keys(facts({ projects: ps }))).toContain("first_launch");
    const first = evaluateAchievements(facts({ projects: ps })).find(
      (a) => a.key === "first_launch"
    )!;
    expect(first.qualifiedAt.getTime()).toBe(Math.min(...ps.map((p) => p.createdAt.getTime())));
  });

  test("five projects earn serial_builder qualified at the fifth chronologically", () => {
    const ps = [project(0), project(0), project(1), project(2), project(3), project(4)];
    const earned = evaluateAchievements(facts({ projects: ps }));
    const serial = earned.find((a) => a.key === "serial_builder")!;
    expect(serial).toBeDefined();
    expect(serial.qualifiedAt.getTime()).toBe([...ps].sort((a, b) => +a.createdAt - +b.createdAt)[4].createdAt.getTime());
  });
});

describe("cycle participation achievements", () => {
  test("projects in one cycle only: no consistent/streak", () => {
    const got = keys(facts({ projects: [project(0), project(0)] }));
    expect(got).not.toContain("consistent_builder");
    expect(got).not.toContain("building_streak");
  });

  test("three distinct cycles earn consistent_builder", () => {
    const p0 = project(0);
    const p2 = project(2);
    const p1 = project(1);
    const got = evaluateAchievements(facts({ projects: [p0, p2, p1] }));
    const consistent = got.find((a) => a.key === "consistent_builder")!;
    expect(consistent).toBeDefined();
    // Qualified at the first project of the third distinct cycle chronologically (cycle 2).
    expect(consistent.qualifiedAt.getTime()).toBe(p2.createdAt.getTime());
    expect(consistent.metrics.cycles).toBe(3);
  });

  test("four consecutive cycles earn building_streak", () => {
    const ps = [project(0), project(1), project(2), project(3)];
    const got = evaluateAchievements(facts({ projects: ps }));
    const streakAward = got.find((a) => a.key === "building_streak")!;
    expect(streakAward).toBeDefined();
    expect(streakAward.metrics.streakCycles).toBe(4);
  });

  test("a skipped week breaks the streak", () => {
    // Cycles 0,1 then gap, then 3,4,5 — never 4 in a row.
    const ps = [project(0), project(1), project(3), project(4), project(5)];
    expect(keys(facts({ projects: ps }))).not.toContain("building_streak");
    expect(keys(facts({ projects: ps }))).toContain("consistent_builder");
  });

  test("streak can start later after an early gap", () => {
    const ps = [project(0), project(2), project(3), project(4), project(5)];
    expect(keys(facts({ projects: ps }))).toContain("building_streak");
  });

  test("multiple projects in one cycle count once toward cycles/streak", () => {
    const ps = [project(0), project(0), project(0), project(1), project(2)];
    const got = keys(facts({ projects: ps }));
    expect(got).toContain("consistent_builder");
    expect(got).not.toContain("building_streak");
  });
});

describe("featured builder", () => {
  test("earns featured_builder qualified at featuredAt", () => {
    const at = new Date("2026-02-02T00:00:00+01:00");
    const earned = evaluateAchievements(
      facts({
        projects: [project(4)],
        featuredPicks: [{ projectId: "px", featuredAt: at, cycleEndAt: new Date(at.getTime() + 1000) }],
      })
    );
    const featured = earned.find((a) => a.key === "featured_builder")!;
    expect(featured.qualifiedAt.getTime()).toBe(at.getTime());
    expect(featured.metrics.featuredPicks).toBe(1);
  });

  test("falls back to cycle end when featuredAt is missing", () => {
    const end = new Date("2026-02-02T00:00:00+01:00");
    const earned = evaluateAchievements(
      facts({ featuredPicks: [{ projectId: "px", featuredAt: null, cycleEndAt: end }] })
    );
    expect(earned.find((a) => a.key === "featured_builder")!.qualifiedAt.getTime()).toBe(end.getTime());
  });
});

describe("community contributor", () => {
  const long = "This is detailed, constructive feedback about the build.";
  const at = (n: number) => new Date(MONDAY + n * 86400000);

  test("three distinct other builders with meaningful comments qualifies", () => {
    const earned = evaluateAchievements(
      facts({
        comments: [
          { projectBuilderId: "a", body: long, createdAt: at(1) },
          { projectBuilderId: "b", body: long, createdAt: at(2) },
          { projectBuilderId: "c", body: long, createdAt: at(3) },
        ],
      })
    );
    const community = earned.find((a) => a.key === "community_contributor")!;
    expect(community).toBeDefined();
    expect(community.qualifiedAt.getTime()).toBe(at(3).getTime());
    expect(community.metrics.buildersHelped).toBe(3);
  });

  test("repeat comments on one builder do not stack", () => {
    const got = keys(
      facts({
        comments: [
          { projectBuilderId: "a", body: long, createdAt: at(1) },
          { projectBuilderId: "a", body: long, createdAt: at(2) },
          { projectBuilderId: "a", body: long, createdAt: at(3) },
        ],
      })
    );
    expect(got).not.toContain("community_contributor");
  });

  test("short reactions below the length floor do not count", () => {
    const got = keys(
      facts({
        comments: [
          { projectBuilderId: "a", body: "nice!", createdAt: at(1) },
          { projectBuilderId: "b", body: "great work 🔥", createdAt: at(2) },
          { projectBuilderId: "c", body: "+1", createdAt: at(3) },
        ],
      })
    );
    expect(got).not.toContain("community_contributor");
  });

  test("two meaningful + one short does not qualify", () => {
    const got = keys(
      facts({
        comments: [
          { projectBuilderId: "a", body: long, createdAt: at(1) },
          { projectBuilderId: "b", body: long, createdAt: at(2) },
          { projectBuilderId: "c", body: "cool", createdAt: at(3) },
        ],
      })
    );
    expect(got).not.toContain("community_contributor");
  });
});

describe("definition snapshots", () => {
  test("awards carry the current definition title/version for snapshotting", () => {
    const earned = evaluateAchievements(facts({ projects: [project(0)] }));
    expect(earned[0].title).toBe(ACHIEVEMENT_DEFINITION_MAP.first_launch.title);
    expect(earned[0].definitionVersion).toBe(ACHIEVEMENT_DEFINITION_MAP.first_launch.version);
  });
});
