import { z } from "zod";

export function normalizeSkillTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned.slice(0, 50));
  }
  return result.slice(0, 20);
}

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Please enter a valid http(s) URL" }
  )
  .optional()
  .nullable();

export const ExperienceSchema = z.object({
  type: z.enum(["JOB", "INTERN", "PROJECT"]),
  title: z.string().trim().min(2, "Title is required").max(140),
  organization: z
    .string()
    .trim()
    .min(2, "Organization or project context is required")
    .max(140),
  location: z.string().trim().max(100).optional().nullable(),
  startDate: z.string().trim().min(2, "Start date is required").max(40),
  endDate: z.string().trim().max(40).optional().nullable(),
  isCurrent: z.boolean().default(false),
  url: optionalUrl,
});

export const WorkBulletSchema = z.object({
  experienceId: z.string().uuid("Invalid experience ID"),
  actionText: z
    .string()
    .trim()
    .min(10, "Describe what you did (at least 10 characters)")
    .max(500, "Keep bullet action under 500 characters"),
  metricText: z.string().trim().max(260).optional().nullable(),
  skillTags: z
    .array(z.string().max(60))
    .default([])
    .transform((tags) => normalizeSkillTags(tags)),
});

export const UpdateWorkBulletSchema = WorkBulletSchema.omit({
  experienceId: true,
});
