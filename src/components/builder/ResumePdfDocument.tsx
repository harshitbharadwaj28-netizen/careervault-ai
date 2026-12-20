import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Link,
  Font,
  StyleSheet,
} from "@react-pdf/renderer";
import { BuilderPayload } from "@/components/builder/types";
import { SECTION_LABELS } from "@/lib/resume/design-schema";

const MM_TO_PT = 2.83465;
const PX_TO_PT = 0.75;

// Disable mid-word hyphenation (e.g. "cross-func-tional") so PDF wrapping
// matches browser layout and ATS parsers extract intact words.
Font.registerHyphenationCallback((word) => [word]);

function stripUrlProtocol(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

export function ResumePdfDocument({ payload }: { payload: BuilderPayload }) {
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

  const padPt = Number((design.pageMarginMm * MM_TO_PT).toFixed(2));
  const sectionGapPt = Number((design.sectionGapPx * PX_TO_PT).toFixed(2));
  const itemGapPt = Number((design.itemGapPx * PX_TO_PT).toFixed(2));
  const expItemGapPt = Number(((design.itemGapPx + 2) * PX_TO_PT).toFixed(2));

  const headlineFontSizePt = Math.max(8.5, design.baseFontSizePt);
  const contactFontSizePt = Math.max(7.5, design.baseFontSizePt - 1);
  const metaFontSizePt = Math.max(8, design.baseFontSizePt - 0.5);
  const headingMarginBottomPt = Number(
    (Math.max(4, design.itemGapPx) * PX_TO_PT + 1.5).toFixed(2)
  );

  const bulletChar = design.bulletStyle === "dash" ? "–" : "•";
  const sep = ` ${design.contactSeparator} `;

  // Note: @react-pdf/renderer resolves unitless lineHeight against each element's
  // own fontSize BEFORE style inheritance, so any style overriding fontSize must
  // explicitly specify its own lineHeight to avoid inheriting the Page's pixel height.
  const styles = StyleSheet.create({
    page: {
      fontFamily: design.fontFamily,
      fontSize: design.baseFontSizePt,
      lineHeight: design.lineHeight,
      padding: padPt,
      color: "#0F172A",
      backgroundColor: "#FFFFFF",
    },
    header: {
      textAlign: design.headerAlignment,
      borderBottomWidth: 1.2,
      borderBottomColor: design.accentColor,
      paddingBottom: 4.5,
    },
    name: {
      fontSize: design.nameFontSizePt,
      lineHeight: 1.15,
      fontWeight: "bold",
      color: design.accentColor,
    },
    headline: {
      fontSize: headlineFontSizePt,
      lineHeight: design.lineHeight,
      color: "#334155",
      marginTop: 1.5,
    },
    contactRow: {
      fontSize: contactFontSizePt,
      lineHeight: design.lineHeight,
      color: "#475569",
      marginTop: 2.5,
    },
    contactLink: {
      color: "#475569",
      textDecoration: "none",
    },
    section: {
      marginTop: sectionGapPt,
    },
    sectionHeading: {
      fontSize: design.headingFontSizePt,
      lineHeight: 1.05,
      fontWeight: "bold",
      color: design.accentColor,
      textTransform: "uppercase",
      letterSpacing: Number((design.headingFontSizePt * 0.04).toFixed(2)),
      borderBottomWidth: design.showSectionDividers ? 0.75 : 0,
      borderBottomColor: design.accentColor,
      paddingBottom: design.showSectionDividers ? 1.5 : 0,
      marginBottom: headingMarginBottomPt,
    },
    bodyText: {
      color: "#1E293B",
    },
    expItemSpaced: {
      marginTop: expItemGapPt,
    },
    expHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
    },
    expTitle: {
      fontWeight: "bold",
    },
    expOrg: {
      color: "#475569",
    },
    expLocation: {
      color: "#64748B",
    },
    expDate: {
      fontSize: metaFontSizePt,
      lineHeight: design.lineHeight,
      color: "#475569",
      flexShrink: 0,
    },
    bulletRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginTop: 1.5,
    },
    certRow: {
      flexDirection: "row",
      alignItems: "flex-start",
    },
    certRowSpaced: {
      marginTop: 1.5,
    },
    bulletMarker: {
      marginRight: 4.5,
      flexShrink: 0,
    },
    bulletText: {
      flex: 1,
    },
    eduRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
    },
    eduRowSpaced: {
      marginTop: itemGapPt,
    },
    eduGrade: {
      color: "#334155",
    },
    footer: {
      position: "absolute",
      bottom: Math.max(14, padPt / 2),
      left: padPt,
      right: padPt,
      textAlign: "center",
      fontSize: 7.5,
      lineHeight: 1.2,
      color: "#94A3B8",
    },
  });

  const contactItems: Array<{ label: string; href?: string }> = [];
  if (design.showEmail && profile.email)
    contactItems.push({ label: profile.email, href: `mailto:${profile.email}` });
  if (design.showPhone && profile.phone)
    contactItems.push({ label: profile.phone });
  if (design.showLocation && profile.location)
    contactItems.push({ label: profile.location });
  if (design.showLinkedIn && profile.linkedinUrl)
    contactItems.push({
      label: stripUrlProtocol(profile.linkedinUrl),
      href: profile.linkedinUrl,
    });
  if (design.showGitHub && profile.githubUrl)
    contactItems.push({
      label: stripUrlProtocol(profile.githubUrl),
      href: profile.githubUrl,
    });
  if (design.showPortfolio && profile.portfolioUrl)
    contactItems.push({
      label: stripUrlProtocol(profile.portfolioUrl),
      href: profile.portfolioUrl,
    });

  const byType = {
    JOB: experiences.filter((e) => e.type === "JOB" && e.enabled),
    INTERN: experiences.filter((e) => e.type === "INTERN" && e.enabled),
    PROJECT: experiences.filter((e) => e.type === "PROJECT" && e.enabled),
  };

  function renderExpGroup(
    key: "experience" | "internships" | "projects",
    list: typeof experiences
  ) {
    const active = list.filter((e) => e.bullets.some((b) => b.enabled));
    if (active.length === 0) return null;

    return (
      <View key={key} style={styles.section}>
        <Text style={styles.sectionHeading}>{SECTION_LABELS[key]}</Text>
        {active.map((exp, idx) => (
          <View
            key={exp.experienceId}
            style={idx > 0 ? styles.expItemSpaced : undefined}
            wrap={false}
          >
            <View style={styles.expHeader}>
              <Text style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.expTitle}>{exp.title}</Text>
                <Text style={styles.expOrg}> — {exp.organization}</Text>
                {exp.location ? (
                  <Text style={styles.expLocation}>, {exp.location}</Text>
                ) : null}
              </Text>
              <Text style={styles.expDate}>
                {exp.startDate} – {exp.isCurrent ? "Present" : exp.endDate || "Present"}
              </Text>
            </View>
            {exp.bullets
              .filter((b) => b.enabled)
              .map((b) => (
                <View key={b.bulletId} style={styles.bulletRow}>
                  <Text style={styles.bulletMarker}>{bulletChar}</Text>
                  <Text style={styles.bulletText}>{b.tailoredText}</Text>
                </View>
              ))}
          </View>
        ))}
      </View>
    );
  }

  return (
    <Document title={`${profile.name} — Resume`} author={profile.name}>
      <Page size={design.pageSize} style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.name}>{profile.name}</Text>
          {design.showHeadline && profile.headline ? (
            <Text style={styles.headline}>{profile.headline}</Text>
          ) : null}
          {contactItems.length > 0 && (
            <Text style={styles.contactRow}>
              {contactItems.map((item, idx) => (
                <React.Fragment key={item.label}>
                  {idx > 0 ? sep : ""}
                  {item.href ? (
                    <Link src={item.href} style={styles.contactLink}>
                      {item.label}
                    </Link>
                  ) : (
                    item.label
                  )}
                </React.Fragment>
              ))}
            </Text>
          )}
        </View>

        {design.sectionOrder.map((key) => {
          if (!design.visibleSections[key]) return null;

          if (key === "summary") {
            if (!tailoredSummary.trim()) return null;
            return (
              <View key={key} style={styles.section}>
                <Text style={styles.sectionHeading}>{SECTION_LABELS.summary}</Text>
                <Text style={styles.bodyText}>{tailoredSummary}</Text>
              </View>
            );
          }

          if (key === "experience") return renderExpGroup("experience", byType.JOB);
          if (key === "internships") return renderExpGroup("internships", byType.INTERN);
          if (key === "projects") return renderExpGroup("projects", byType.PROJECT);

          if (key === "skills") {
            if (selectedSkills.length === 0) return null;
            return (
              <View key={key} style={styles.section}>
                <Text style={styles.sectionHeading}>{SECTION_LABELS.skills}</Text>
                <Text style={styles.bodyText}>{selectedSkills.join(" • ")}</Text>
              </View>
            );
          }

          if (key === "education") {
            if (education.length === 0) return null;
            return (
              <View key={key} style={styles.section}>
                <Text style={styles.sectionHeading}>{SECTION_LABELS.education}</Text>
                {education.map((edu, idx) => (
                  <View
                    key={edu.id}
                    style={idx > 0 ? [styles.eduRow, styles.eduRowSpaced] : styles.eduRow}
                  >
                    <Text style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.expTitle}>{edu.degree}</Text>
                      {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                      <Text style={styles.expOrg}>, {edu.institution}</Text>
                      {edu.grade ? (
                        <Text style={styles.eduGrade}> ({edu.grade})</Text>
                      ) : null}
                    </Text>
                    <Text style={styles.expDate}>
                      {edu.startYear}–{edu.endYear ?? "Present"}
                    </Text>
                  </View>
                ))}
              </View>
            );
          }

          if (key === "certifications") {
            if (certifications.length === 0) return null;
            return (
              <View key={key} style={styles.section}>
                <Text style={styles.sectionHeading}>{SECTION_LABELS.certifications}</Text>
                {certifications.map((cert, idx) => (
                  <View
                    key={cert.id}
                    style={idx > 0 ? [styles.certRow, styles.certRowSpaced] : styles.certRow}
                  >
                    <Text style={styles.bulletMarker}>{bulletChar}</Text>
                    <Text style={styles.bulletText}>
                      <Text style={styles.expTitle}>{cert.title}</Text> — {cert.issuer}
                      {cert.issueDate ? ` (${cert.issueDate})` : ""}
                    </Text>
                  </View>
                ))}
              </View>
            );
          }

          return null;
        })}

        {design.showFooter && design.footerTextMode !== "none" && (
          <Text
            style={styles.footer}
            fixed
            render={({ pageNumber, totalPages }) =>
              design.footerTextMode === "page_numbers"
                ? `Page ${pageNumber} of ${totalPages}`
                : `Updated ${updatedAtLabel}`
            }
          />
        )}
      </Page>
    </Document>
  );
}
