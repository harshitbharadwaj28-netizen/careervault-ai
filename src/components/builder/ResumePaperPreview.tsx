"use client";

import React, { useEffect, useRef, useState } from "react";
import { BuilderPayload } from "@/components/builder/types";
import { SECTION_LABELS } from "@/lib/resume/design-schema";

interface ResumePaperPreviewProps {
  payload: BuilderPayload;
  zoom?: number;
  onEstimatedPagesChange?: (pages: number) => void;
}

const CSS_FONT_MAP = {
  Helvetica: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  "Times-Roman": '"Times New Roman", Times, Georgia, serif',
  Courier: '"Courier New", Courier, monospace',
};

function stripUrlProtocol(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

export function ResumePaperPreview({
  payload,
  zoom = 1,
  onEstimatedPagesChange,
}: ResumePaperPreviewProps) {
  const {
    profile,
    education,
    certifications,
    tailoredSummary,
    selectedSkills,
    experiences,
    design,
    updatedAtLabel,
  } = payload;

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [estimatedPages, setEstimatedPages] = useState(1);

  const isA4 = design.pageSize === "A4";
  const pageWidthMm = isA4 ? 210 : 215.9;
  const pageHeightMm = isA4 ? 297 : 279.4;

  // 1mm ~= 3.7795px at 96dpi
  const singlePageHeightPx = pageHeightMm * 3.7795;

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;

    const measure = () => {
      const h = el.scrollHeight;
      const pages = Math.max(1, Math.ceil((h - 8) / singlePageHeightPx));
      setEstimatedPages(pages);
      onEstimatedPagesChange?.(pages);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [singlePageHeightPx, onEstimatedPagesChange, payload]);

  const contactParts: string[] = [];
  if (design.showEmail && profile.email) contactParts.push(profile.email);
  if (design.showPhone && profile.phone) contactParts.push(profile.phone);
  if (design.showLocation && profile.location) contactParts.push(profile.location);
  if (design.showLinkedIn && profile.linkedinUrl)
    contactParts.push(stripUrlProtocol(profile.linkedinUrl));
  if (design.showGitHub && profile.githubUrl)
    contactParts.push(stripUrlProtocol(profile.githubUrl));
  if (design.showPortfolio && profile.portfolioUrl)
    contactParts.push(stripUrlProtocol(profile.portfolioUrl));

  const bulletChar = design.bulletStyle === "dash" ? "–" : "•";
  const sep = ` ${design.contactSeparator} `;

  const byType = {
    JOB: experiences.filter((e) => e.type === "JOB" && e.enabled),
    INTERN: experiences.filter((e) => e.type === "INTERN" && e.enabled),
    PROJECT: experiences.filter((e) => e.type === "PROJECT" && e.enabled),
  };

  function renderSectionHeading(title: string) {
    return (
      <h2
        style={{
          fontSize: `${design.headingFontSizePt}pt`,
          color: design.accentColor,
          borderBottom: design.showSectionDividers
            ? `1px solid ${design.accentColor}`
            : "none",
          paddingBottom: design.showSectionDividers ? "2px" : "0px",
          marginBottom: `${Math.max(4, design.itemGapPx)}px`,
          letterSpacing: "0.04em",
        }}
        className="font-bold uppercase"
      >
        {title}
      </h2>
    );
  }

  function renderExperienceGroup(
    key: "experience" | "internships" | "projects",
    list: typeof experiences
  ) {
    if (list.length === 0) return null;
    const activeItems = list.filter((e) => e.bullets.some((b) => b.enabled));
    if (activeItems.length === 0) return null;

    return (
      <section key={key} style={{ marginTop: `${design.sectionGapPx}px` }}>
        {renderSectionHeading(SECTION_LABELS[key])}
        <div style={{ display: "flex", flexDirection: "column", gap: `${design.itemGapPx + 2}px` }}>
          {activeItems.map((exp) => (
            <div key={exp.experienceId}>
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-bold">{exp.title}</span>
                  <span className="text-slate-600"> — {exp.organization}</span>
                  {exp.location && (
                    <span className="text-slate-500">, {exp.location}</span>
                  )}
                </div>
                <span className="shrink-0 text-slate-600" style={{ fontSize: `${Math.max(8, design.baseFontSizePt - 0.5)}pt` }}>
                  {exp.startDate} – {exp.isCurrent ? "Present" : exp.endDate || "Present"}
                </span>
              </div>
              <ul style={{ marginTop: "2px", paddingLeft: "0px", listStyle: "none" }}>
                {exp.bullets
                  .filter((b) => b.enabled)
                  .map((b) => (
                    <li
                      key={b.bulletId}
                      style={{
                        display: "flex",
                        gap: "6px",
                        marginTop: "2px",
                        alignItems: "flex-start",
                      }}
                    >
                      <span aria-hidden="true" style={{ flexShrink: 0 }}>
                        {bulletChar}
                      </span>
                      <span className="break-words">{b.tailoredText}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div
      style={{
        transform: `scale(${zoom})`,
        transformOrigin: "top center",
        transition: "transform 150ms ease",
      }}
    >
      <div
        ref={sheetRef}
        className="print-only-sheet relative bg-white shadow-xl border border-slate-300 text-slate-900"
        style={{
          width: `${pageWidthMm}mm`,
          minHeight: `${pageHeightMm}mm`,
          padding: `${design.pageMarginMm}mm`,
          fontFamily: CSS_FONT_MAP[design.fontFamily],
          fontSize: `${design.baseFontSizePt}pt`,
          lineHeight: design.lineHeight,
        }}
      >
        {/* Visual Page 1 End Guide (screen only) */}
        {estimatedPages > 1 && (
          <div
            className="no-print pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-amber-400"
            style={{ top: `${pageHeightMm}mm` }}
          >
            <span className="absolute right-2 -top-5 rounded bg-amber-100 border border-amber-300 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-amber-800">
              Page 1 ends here — tighten spacing to fit 1 page
            </span>
          </div>
        )}

        {/* Header */}
        <header
          style={{
            textAlign: design.headerAlignment,
            borderBottom: `1.5px solid ${design.accentColor}`,
            paddingBottom: "8px",
          }}
        >
          <h1
            style={{
              fontSize: `${design.nameFontSizePt}pt`,
              color: design.accentColor,
              lineHeight: 1.15,
            }}
            className="font-bold tracking-tight"
          >
            {profile.name}
          </h1>
          {design.showHeadline && profile.headline && (
            <p
              className="text-slate-700 font-medium"
              style={{
                fontSize: `${Math.max(8.5, design.baseFontSizePt)}pt`,
                marginTop: "2px",
              }}
            >
              {profile.headline}
            </p>
          )}
          {contactParts.length > 0 && (
            <p
              className="text-slate-600 break-words"
              style={{
                fontSize: `${Math.max(7.5, design.baseFontSizePt - 1)}pt`,
                marginTop: "4px",
              }}
            >
              {contactParts.join(sep)}
            </p>
          )}
        </header>

        {/* Ordered Sections */}
        {design.sectionOrder.map((key) => {
          if (!design.visibleSections[key]) return null;

          if (key === "summary") {
            if (!tailoredSummary.trim()) return null;
            return (
              <section key={key} style={{ marginTop: `${design.sectionGapPx}px` }}>
                {renderSectionHeading(SECTION_LABELS.summary)}
                <p className="text-slate-800 break-words">{tailoredSummary}</p>
              </section>
            );
          }

          if (key === "experience") return renderExperienceGroup("experience", byType.JOB);
          if (key === "internships") return renderExperienceGroup("internships", byType.INTERN);
          if (key === "projects") return renderExperienceGroup("projects", byType.PROJECT);

          if (key === "skills") {
            if (selectedSkills.length === 0) return null;
            return (
              <section key={key} style={{ marginTop: `${design.sectionGapPx}px` }}>
                {renderSectionHeading(SECTION_LABELS.skills)}
                <p className="text-slate-800 break-words">
                  {selectedSkills.join(" • ")}
                </p>
              </section>
            );
          }

          if (key === "education") {
            if (education.length === 0) return null;
            return (
              <section key={key} style={{ marginTop: `${design.sectionGapPx}px` }}>
                {renderSectionHeading(SECTION_LABELS.education)}
                <div style={{ display: "flex", flexDirection: "column", gap: `${design.itemGapPx}px` }}>
                  {education.map((edu) => (
                    <div key={edu.id} className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="font-bold">{edu.degree}</span>
                        {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                        <span className="text-slate-600">, {edu.institution}</span>
                        {edu.grade ? (
                          <span className="text-slate-700"> ({edu.grade})</span>
                        ) : null}
                      </div>
                      <span
                        className="shrink-0 text-slate-600"
                        style={{ fontSize: `${Math.max(8, design.baseFontSizePt - 0.5)}pt` }}
                      >
                        {edu.startYear}–{edu.endYear ?? "Present"}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (key === "certifications") {
            if (certifications.length === 0) return null;
            return (
              <section key={key} style={{ marginTop: `${design.sectionGapPx}px` }}>
                {renderSectionHeading(SECTION_LABELS.certifications)}
                <ul style={{ paddingLeft: "0px", listStyle: "none" }}>
                  {certifications.map((cert) => (
                    <li
                      key={cert.id}
                      style={{ display: "flex", gap: "6px", marginTop: "2px" }}
                    >
                      <span aria-hidden="true">{bulletChar}</span>
                      <span>
                        <span className="font-semibold">{cert.title}</span> — {cert.issuer}
                        {cert.issueDate ? ` (${cert.issueDate})` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          }

          return null;
        })}

        {/* Optional Footer */}
        {design.showFooter && design.footerTextMode !== "none" && (
          <footer
            className="text-slate-400 text-center"
            style={{
              marginTop: `${design.sectionGapPx + 8}px`,
              fontSize: "7.5pt",
            }}
          >
            {design.footerTextMode === "page_numbers"
              ? `Page 1 of ${estimatedPages}`
              : `Updated ${updatedAtLabel}`}
          </footer>
        )}
      </div>
    </div>
  );
}
