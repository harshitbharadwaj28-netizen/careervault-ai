import { z } from "zod";

export const ResumeSectionKeySchema = z.enum([
  "summary",
  "experience",
  "internships",
  "projects",
  "skills",
  "education",
  "certifications",
]);

export type ResumeSectionKey = z.infer<typeof ResumeSectionKeySchema>;

export const DensityPresetSchema = z.enum([
  "ultra_dense",
  "compact_ats",
  "standard_executive",
]);

export type DensityPreset = z.infer<typeof DensityPresetSchema>;

export const ResumeDesignConfigSchema = z.object({
  pageSize: z.enum(["A4", "LETTER"]).default("A4"),
  densityPreset: DensityPresetSchema.default("compact_ats"),
  pageMarginMm: z.number().min(8).max(22).default(12),
  sectionGapPx: z.number().min(6).max(24).default(12),
  itemGapPx: z.number().min(2).max(12).default(6),

  sectionOrder: z
    .array(ResumeSectionKeySchema)
    .default([
      "summary",
      "experience",
      "internships",
      "projects",
      "skills",
      "education",
      "certifications",
    ]),
  visibleSections: z.object({
    summary: z.boolean().default(true),
    experience: z.boolean().default(true),
    internships: z.boolean().default(true),
    projects: z.boolean().default(true),
    skills: z.boolean().default(true),
    education: z.boolean().default(true),
    certifications: z.boolean().default(true),
  }),

  fontFamily: z.enum(["Helvetica", "Times-Roman", "Courier"]).default("Helvetica"),
  baseFontSizePt: z.number().min(8.5).max(12).default(10),
  nameFontSizePt: z.number().min(15).max(24).default(18),
  headingFontSizePt: z.number().min(9.5).max(14).default(11),
  lineHeight: z.number().min(1.15).max(1.6).default(1.32),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#1E3A5F"),
  bulletStyle: z.enum(["disc", "dash"]).default("disc"),
  showSectionDividers: z.boolean().default(true),

  headerAlignment: z.enum(["left", "center"]).default("center"),
  contactSeparator: z.enum(["|", "•", "—"]).default("|"),
  showHeadline: z.boolean().default(true),
  showPhone: z.boolean().default(true),
  showEmail: z.boolean().default(true),
  showLocation: z.boolean().default(true),
  showLinkedIn: z.boolean().default(true),
  showGitHub: z.boolean().default(true),
  showPortfolio: z.boolean().default(false),
  showFooter: z.boolean().default(false),
  footerTextMode: z.enum(["none", "page_numbers", "updated_date"]).default("none"),
});

export type ResumeDesignConfig = z.infer<typeof ResumeDesignConfigSchema>;

export const DENSITY_PRESETS: Record<
  DensityPreset,
  Pick<
    ResumeDesignConfig,
    "pageMarginMm" | "sectionGapPx" | "itemGapPx" | "baseFontSizePt" | "lineHeight"
  >
> = {
  ultra_dense: {
    pageMarginMm: 9,
    sectionGapPx: 7,
    itemGapPx: 3,
    baseFontSizePt: 9,
    lineHeight: 1.2,
  },
  compact_ats: {
    pageMarginMm: 12,
    sectionGapPx: 12,
    itemGapPx: 6,
    baseFontSizePt: 10,
    lineHeight: 1.32,
  },
  standard_executive: {
    pageMarginMm: 16,
    sectionGapPx: 16,
    itemGapPx: 8,
    baseFontSizePt: 10.5,
    lineHeight: 1.42,
  },
};

export const DEFAULT_RESUME_DESIGN_CONFIG: ResumeDesignConfig = {
  pageSize: "A4",
  densityPreset: "compact_ats",
  pageMarginMm: 12,
  sectionGapPx: 12,
  itemGapPx: 6,
  sectionOrder: [
    "summary",
    "experience",
    "internships",
    "projects",
    "skills",
    "education",
    "certifications",
  ],
  visibleSections: {
    summary: true,
    experience: true,
    internships: true,
    projects: true,
    skills: true,
    education: true,
    certifications: true,
  },
  fontFamily: "Helvetica",
  baseFontSizePt: 10,
  nameFontSizePt: 18,
  headingFontSizePt: 11,
  lineHeight: 1.32,
  accentColor: "#1E3A5F",
  bulletStyle: "disc",
  showSectionDividers: true,
  headerAlignment: "center",
  contactSeparator: "|",
  showHeadline: true,
  showPhone: true,
  showEmail: true,
  showLocation: true,
  showLinkedIn: true,
  showGitHub: true,
  showPortfolio: false,
  showFooter: false,
  footerTextMode: "none",
};

export const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: "Professional Summary",
  experience: "Work Experience",
  internships: "Internships",
  projects: "Projects",
  skills: "Technical Skills",
  education: "Education",
  certifications: "Certifications",
};
