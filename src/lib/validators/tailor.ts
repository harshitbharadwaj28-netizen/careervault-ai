import { z } from "zod";
import { ResumeDesignConfigSchema } from "@/lib/resume/design-schema";

export const ParsedJDSchema = z.object({
  requiredSkills: z.array(z.string()).default([]),
  preferredSkills: z.array(z.string()).default([]),
  softSkills: z.array(z.string()).default([]),
  responsibilities: z.array(z.string()).default([]),
  seniority: z.string().default("Entry-Level / Junior"),
  keyActionVerbs: z.array(z.string()).default([]),
});

export const AnalyzeRequestSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required").max(120),
  roleTitle: z.string().trim().min(2, "Target role title is required").max(140),
  rawJD: z
    .string()
    .trim()
    .min(40, "Please paste a more complete Job Description (40+ chars).")
    .max(25_000),
});

export const RewriteRequestSchema = z.object({
  companyName: z.string().trim().min(1).max(120),
  roleTitle: z.string().trim().min(2).max(140),
  parsedJD: ParsedJDSchema,
  selectedBulletIds: z
    .array(z.string().uuid())
    .min(1, "Select at least 1 bullet to tailor.")
    .max(30),
});

export const RewriteLLMResponseSchema = z.object({
  tailoredSummary: z.string().min(10).max(700),
  rewrittenBullets: z.array(
    z.object({
      bulletId: z.string(),
      tailoredText: z.string().min(5).max(600),
    })
  ),
});

export const SelectedBulletSnapshotSchema = z.object({
  bulletId: z.string(),
  originalText: z.string(),
  tailoredText: z.string(),
  enabled: z.boolean().default(true),
  relevanceScore: z.number().optional(),
  warnings: z.array(z.string()).optional(),
});

export const SelectedExperienceSnapshotSchema = z.object({
  experienceId: z.string(),
  type: z.enum(["JOB", "INTERN", "PROJECT"]),
  title: z.string(),
  organization: z.string(),
  location: z.string().nullable().optional(),
  startDate: z.string(),
  endDate: z.string().nullable().optional(),
  isCurrent: z.boolean().default(false),
  url: z.string().nullable().optional(),
  enabled: z.boolean().default(true),
  bullets: z.array(SelectedBulletSnapshotSchema),
});

export type SelectedExperienceSnapshot = z.infer<
  typeof SelectedExperienceSnapshotSchema
>;

export const SaveDraftSchema = z.object({
  companyName: z.string().trim().min(1).max(120),
  roleTitle: z.string().trim().min(2).max(140),
  rawJD: z.string().min(10).max(25_000),
  parsedJD: ParsedJDSchema,
  baselineScore: z.number().min(0).max(100),
  tailoredScore: z.number().min(0).max(100),
  tailoredSummary: z.string().max(1000),
  selectedSkills: z.array(z.string()).max(60),
  selectedBulletsJson: z.array(SelectedExperienceSnapshotSchema),
  designConfigJson: ResumeDesignConfigSchema.optional(),
});
