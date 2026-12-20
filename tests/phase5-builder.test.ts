import { describe, it, expect } from "vitest";
import {
  DEFAULT_RESUME_DESIGN_CONFIG,
  DENSITY_PRESETS,
  ResumeDesignConfigSchema,
} from "@/lib/resume/design-schema";
import { evaluateAtsSafety } from "@/lib/resume/ats-check";
import { sanitizePdfFilename } from "@/lib/resume/filename";

describe("Phase 5 Resume Builder Schema, ATS Check & Filename", () => {
  it("validates default config and density presets", () => {
    expect(ResumeDesignConfigSchema.safeParse(DEFAULT_RESUME_DESIGN_CONFIG).success).toBe(true);
    for (const preset of Object.values(DENSITY_PRESETS)) {
      const merged = { ...DEFAULT_RESUME_DESIGN_CONFIG, ...preset };
      expect(ResumeDesignConfigSchema.safeParse(merged).success).toBe(true);
    }

    expect(
      ResumeDesignConfigSchema.safeParse({
        ...DEFAULT_RESUME_DESIGN_CONFIG,
        pageMarginMm: 1, // too narrow
      }).success
    ).toBe(false);
  });

  it("evaluates ATS safety accurately", () => {
    const pass = evaluateAtsSafety(DEFAULT_RESUME_DESIGN_CONFIG, {
      hasEmail: true,
      skillsCount: 8,
      hasSelectedBullets: true,
    });
    expect(pass.overall).toBe("pass");

    const warn = evaluateAtsSafety(
      { ...DEFAULT_RESUME_DESIGN_CONFIG, baseFontSizePt: 8.5, showEmail: false },
      { hasEmail: true, skillsCount: 0, hasSelectedBullets: false }
    );
    expect(warn.overall).toBe("warn");
  });

  it("sanitizes PDF filenames for Windows safety", () => {
    const file = sanitizePdfFilename(
      "Aarav Sharma",
      "ABC: Tech/Labs?",
      'Backend "Intern"*'
    );
    expect(file).toBe("Aarav_Sharma_Resume_ABC_TechLabs_Backend_Intern.pdf");
    expect(file).not.toMatch(/[<>:"/\\|?*]/);
  });
});
