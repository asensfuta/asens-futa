import { describe, expect, test } from "bun:test";
import {
  FEATURED_RUBRIC,
  generateWeeklyFeedback,
  isAiConfigured,
  parseWeeklyFeedbackNarrative,
  toBlindedJudgeInput,
  weightedScore,
  type JudgeCandidateInput,
} from "../ai";

const validNarrative = {
  overallAssessment: "A focused study tool with a clear niche and credible evidence of a working build.",
  strengths: ["Clear problem framing for exam preparation.", "Concrete feature list grounded in the description."],
  improvements: ["The description does not explain how spaced repetition is scheduled."],
  recommendations: ["Add one screenshot of the drill summary screen.", "Document the offline sync behaviour."],
  limitations: ["Source code and runtime behaviour were not inspected."],
};

const allScores = Object.fromEntries(FEATURED_RUBRIC.map((d) => [d.id, 75])) as Record<string, number>;

const evidence: JudgeCandidateInput = toBlindedJudgeInput({
  id: "p1",
  title: "TestDrill",
  tagline: "Adaptive past-question drills",
  description: "Turns past questions into spaced-repetition drills with weak-spot analytics.",
  track: "WEB",
  techStack: ["React", "SQLite"],
  demoUrl: "https://demo.example.com",
  repoUrl: null,
  thumbnailMediaId: "m1",
  screenshotIds: [],
});

describe("parseWeeklyFeedbackNarrative", () => {
  test("accepts a well-formed narrative", () => {
    expect(parseWeeklyFeedbackNarrative(validNarrative)).not.toBeNull();
  });

  test("rejects missing fields", () => {
    expect(parseWeeklyFeedbackNarrative({ overallAssessment: "x" })).toBeNull();
    expect(parseWeeklyFeedbackNarrative({})).toBeNull();
    expect(parseWeeklyFeedbackNarrative(null)).toBeNull();
    expect(parseWeeklyFeedbackNarrative("text")).toBeNull();
  });

  test("rejects empty strings and empty arrays", () => {
    expect(parseWeeklyFeedbackNarrative({ ...validNarrative, overallAssessment: "  " })).toBeNull();
    expect(parseWeeklyFeedbackNarrative({ ...validNarrative, strengths: [] })).toBeNull();
    expect(parseWeeklyFeedbackNarrative({ ...validNarrative, strengths: [""] })).toBeNull();
  });

  test("rejects over-length content", () => {
    expect(
      parseWeeklyFeedbackNarrative({ ...validNarrative, overallAssessment: "x".repeat(1201) })
    ).toBeNull();
    expect(
      parseWeeklyFeedbackNarrative({ ...validNarrative, strengths: Array(7).fill("ok") })
    ).toBeNull();
    expect(
      parseWeeklyFeedbackNarrative({ ...validNarrative, limitations: Array(5).fill("ok") })
    ).toBeNull();
  });

  test("rejects wrong types", () => {
    expect(parseWeeklyFeedbackNarrative({ ...validNarrative, strengths: "many" })).toBeNull();
    expect(parseWeeklyFeedbackNarrative({ ...validNarrative, strengths: [42] })).toBeNull();
  });

  test("trims whitespace on accepted values", () => {
    const parsed = parseWeeklyFeedbackNarrative({
      ...validNarrative,
      overallAssessment: `  ${validNarrative.overallAssessment}  `,
      strengths: validNarrative.strengths.map((s) => ` ${s} `),
    });
    expect(parsed?.overallAssessment).toBe(validNarrative.overallAssessment);
    expect(parsed?.strengths[0]).toBe(validNarrative.strengths[0]);
  });
});

describe("generateWeeklyFeedback fail-soft behavior", () => {
  test("returns ai_unconfigured without an API key (never throws)", async () => {
    const saved = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      expect(isAiConfigured()).toBe(false);
      const result = await generateWeeklyFeedback({
        evidence,
        scores: allScores,
        weightedScore: weightedScore(allScores),
        isFeaturedPick: false,
      });
      expect(result).toEqual({ ok: false, error: "ai_unconfigured" });
    } finally {
      if (saved !== undefined) process.env.GEMINI_API_KEY = saved;
    }
  });
});

describe("blinded evidence whitelist (feedback reuses judging input)", () => {
  test("evidence carries presence flags, never URLs or identity", () => {
    expect(evidence.hasDemoLink).toBe(true);
    expect(evidence.hasRepoLink).toBe(false);
    expect(evidence.hasThumbnail).toBe(true);
    const serialized = JSON.stringify(evidence);
    expect(serialized).not.toContain("demo.example.com");
  });
});
