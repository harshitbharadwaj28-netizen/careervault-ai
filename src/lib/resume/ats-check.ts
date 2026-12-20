import { ResumeDesignConfig } from "@/lib/resume/design-schema";

export interface AtsCheckItem {
  id: string;
  label: string;
  status: "pass" | "warn";
  detail: string;
}

export interface AtsSafetyResult {
  overall: "pass" | "warn";
  checks: AtsCheckItem[];
}

export function evaluateAtsSafety(
  config: ResumeDesignConfig,
  context: {
    hasEmail: boolean;
    skillsCount: number;
    hasSelectedBullets: boolean;
  }
): AtsSafetyResult {
  const checks: AtsCheckItem[] = [
    {
      id: "linear-layout",
      label: "Single-column linear flow",
      status: "pass",
      detail: "Standard reading order with zero multi-column graphics or tables.",
    },
    {
      id: "selectable-text",
      label: "100% selectable PDF text",
      status: "pass",
      detail: "Generated natively via @react-pdf/renderer with standard fonts.",
    },
    {
      id: "font-size",
      label: "Readable body font size",
      status: config.baseFontSizePt >= 9 ? "pass" : "warn",
      detail:
        config.baseFontSizePt >= 9
          ? `Base font is ${config.baseFontSizePt}pt (recommended ≥ 9pt).`
          : `Base font (${config.baseFontSizePt}pt) is very small; ATS parsers and recruiters prefer ≥ 9pt.`,
    },
    {
      id: "margins",
      label: "Safe page margins",
      status: config.pageMarginMm >= 8 ? "pass" : "warn",
      detail:
        config.pageMarginMm >= 8
          ? `Page margins are ${config.pageMarginMm}mm (safe print range).`
          : `Page margins (${config.pageMarginMm}mm) risk printer clipping.`,
    },
    {
      id: "contact-email",
      label: "Contact email visible",
      status: config.showEmail && context.hasEmail ? "pass" : "warn",
      detail:
        config.showEmail && context.hasEmail
          ? "Recruiter email address is shown in the header."
          : "Enable Email in Header/Footer so recruiters can contact you.",
    },
    {
      id: "skills-section",
      label: "Skills section included",
      status:
        config.visibleSections.skills && context.skillsCount > 0
          ? "pass"
          : "warn",
      detail:
        config.visibleSections.skills && context.skillsCount > 0
          ? `${context.skillsCount} verified skills displayed.`
          : "Turn on Skills section for optimal keyword matching.",
    },
    {
      id: "experience-content",
      label: "Verified experience bullets",
      status: context.hasSelectedBullets ? "pass" : "warn",
      detail: context.hasSelectedBullets
        ? "At least one experience/project bullet is enabled."
        : "No bullets are currently enabled in Sections.",
    },
  ];

  return {
    overall: checks.some((c) => c.status === "warn") ? "warn" : "pass",
    checks,
  };
}
