import { describe, it, expect } from "vitest";
import { cosineSimilarity } from "@/lib/matching/cosine";
import { normalizeSkill, normalizeSkillList } from "@/lib/matching/skill-normalizer";
import { extractJDFallback } from "@/lib/matching/fallback-parser";
import {
  computeATSScore,
  detectPotentialHallucinations,
  scoreBulletAgainstJD,
} from "@/lib/matching/scorer";

describe("Phase 4 Matching, Scoring & Anti-Hallucination Engine", () => {
  it("computes cosine similarity and guards mismatched/zero vectors", () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1.0);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0.0);
    expect(cosineSimilarity([0, 0], [1, 2])).toBe(0);
    expect(cosineSimilarity([1, 2], [1, 2, 3])).toBeNull();
    expect(cosineSimilarity([], [])).toBeNull();
  });

  it("normalizes common technology aliases cleanly", () => {
    expect(normalizeSkill("ReactJS")).toBe("react");
    expect(normalizeSkill("Postgres")).toBe("postgresql");
    expect(normalizeSkillList(["Node.js", "nodejs", "TS", "TypeScript"])).toEqual([
      "node.js",
      "typescript",
    ]);
  });

  it("ranks Backend/SQL bullets higher than Graphic Design on a Backend JD", () => {
    const jd = extractJDFallback(
      "Seeking a Backend Developer skilled in Node.js, PostgreSQL, SQL, and REST APIs. Preferred: Docker."
    );
    expect(jd.requiredSkills).toContain("Node.js");
    expect(jd.requiredSkills).toContain("PostgreSQL");

    const backendBullet = scoreBulletAgainstJD(
      {
        id: "b1",
        experienceId: "e1",
        actionText: "Optimized PostgreSQL queries and Node.js REST API endpoints",
        metricText: "Cut latency by 60%",
        skillTags: ["PostgreSQL", "SQL", "Node.js", "REST API"],
        embedding: [0.9, 0.8, 0.1],
        embeddingModel: "local:test",
      },
      jd,
      [0.95, 0.75, 0.05],
      "local:test"
    );

    const designBullet = scoreBulletAgainstJD(
      {
        id: "b2",
        experienceId: "e1",
        actionText: "Designed event posters and banners in Canva",
        metricText: "Delivered 18 assets",
        skillTags: ["Canva", "Graphic Design"],
        embedding: [0.05, 0.1, 0.95],
        embeddingModel: "local:test",
      },
      jd,
      [0.95, 0.75, 0.05],
      "local:test"
    );

    expect(backendBullet.scoringMode).toBe("hybrid");
    expect(backendBullet.relevanceScore).toBeGreaterThan(designBullet.relevanceScore + 40);
  });

  it("computes fair Baseline vs Tailored ATS scores with identical formula", () => {
    const jd = {
      requiredSkills: ["React", "TypeScript", "PostgreSQL", "Node.js"],
      preferredSkills: ["Docker", "CI/CD"],
      softSkills: [],
      responsibilities: ["Build React dashboards and optimize PostgreSQL queries"],
      seniority: "Intern",
      keyActionVerbs: ["build", "optimize"],
    };

    const baseline = computeATSScore("Designed Canva event posters.", ["Canva"], jd);
    const tailored = computeATSScore(
      "Built React and TypeScript dashboards and optimized PostgreSQL queries with Node.js.",
      ["React", "TypeScript", "PostgreSQL", "Node.js", "CI/CD"],
      jd
    );

    expect(tailored.score).toBeGreaterThan(baseline.score + 50);
    expect(tailored.requiredMissing).toEqual([]);
    expect(tailored.preferredMissing).toEqual(["Docker"]);
  });

  it("flags invented metrics and unverified skills in rewritten bullets", () => {
    const warnings = detectPotentialHallucinations(
      "Built REST APIs with Node.js and PostgreSQL cutting latency by 40%.",
      "Built Kubernetes REST APIs with Node.js and PostgreSQL cutting latency by 95%.",
      ["Node.js", "PostgreSQL", "REST API"]
    );

    expect(warnings.some((w) => w.includes("95%"))).toBe(true);
    expect(warnings.some((w) => w.includes("Kubernetes"))).toBe(true);
  });
});
