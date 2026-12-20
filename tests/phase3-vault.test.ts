import { describe, it, expect } from "vitest";
import { normalizeSkillTags, WorkBulletSchema } from "@/lib/validators/vault";
import { EducationSchema } from "@/lib/validators/profile";

describe("Phase 3 Vault & Profile Validators", () => {
  it("normalizes, trims, and deduplicates skill tags case-insensitively", () => {
    expect(
      normalizeSkillTags(["  React ", "react", "Node.js", "", "  NODE.JS  ", "SQL"])
    ).toEqual(["React", "Node.js", "SQL"]);
  });

  it("validates STAR work bullets properly", () => {
    expect(
      WorkBulletSchema.safeParse({
        experienceId: "11111111-1111-4111-8111-111111111111",
        actionText: "Built optimized PostgreSQL queries for order analytics",
        metricText: "Cut query latency by 55%",
        skillTags: ["PostgreSQL", "postgresql", "SQL"],
      }).success
    ).toBe(true);

    expect(
      WorkBulletSchema.safeParse({
        experienceId: "not-a-uuid",
        actionText: "Too short",
      }).success
    ).toBe(false);
  });

  it("rejects education endYear before startYear", () => {
    expect(
      EducationSchema.safeParse({
        institution: "Amity University Online",
        degree: "BCA",
        startYear: 2026,
        endYear: 2023,
      }).success
    ).toBe(false);
  });
});
