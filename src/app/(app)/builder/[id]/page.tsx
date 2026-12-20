"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Download,
  Printer,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  LayoutTemplate,
  ListTree,
  Palette,
  PanelTop,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  DEFAULT_RESUME_DESIGN_CONFIG,
  ResumeDesignConfig,
} from "@/lib/resume/design-schema";
import { evaluateAtsSafety } from "@/lib/resume/ats-check";
import { downloadResumePdf } from "@/lib/resume/pdf-download";
import { SelectedExperienceSnapshot } from "@/lib/validators/tailor";
import {
  BuilderCertification,
  BuilderEducation,
  BuilderPayload,
  BuilderProfile,
} from "@/components/builder/types";
import { LayoutTab } from "@/components/builder/tabs/LayoutTab";
import { SectionsTab } from "@/components/builder/tabs/SectionsTab";
import { StylingTab } from "@/components/builder/tabs/StylingTab";
import { HeaderFooterTab } from "@/components/builder/tabs/HeaderFooterTab";
import { ResumePaperPreview } from "@/components/builder/ResumePaperPreview";
import { useToast } from "@/components/ui/ToastProvider";

type BuilderTab = "layout" | "sections" | "styling" | "header_footer";

export default function ResumeBuilderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const resumeId = params.id;

  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [activeTab, setActiveTab] = useState<BuilderTab>("layout");
  const [mobilePane, setMobilePane] = useState<"controls" | "preview">("controls");
  const [zoom, setZoom] = useState(0.85);
  const [estimatedPages, setEstimatedPages] = useState(1);
  const [showAtsTooltip, setShowAtsTooltip] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [versionNumber, setVersionNumber] = useState(1);
  const [updatedAt, setUpdatedAt] = useState<string>("");

  const [profile, setProfile] = useState<BuilderProfile | null>(null);
  const [education, setEducation] = useState<BuilderEducation[]>([]);
  const [certifications, setCertifications] = useState<BuilderCertification[]>([]);

  const [design, setDesign] = useState<ResumeDesignConfig>(
    DEFAULT_RESUME_DESIGN_CONFIG
  );
  const [summary, setSummary] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [experiences, setExperiences] = useState<SelectedExperienceSnapshot[]>([]);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/resumes/${resumeId}`)
      .then(async (res) => {
        if (res.status === 404) {
          if (active) setNotFoundErr(true);
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Load failed");
        if (!active) return;

        setCompanyName(data.application.companyName);
        setRoleTitle(data.application.roleTitle);
        setVersionNumber(data.resume.versionNumber);
        setUpdatedAt(data.resume.updatedAt);
        setProfile(data.profile);
        setEducation(data.education || []);
        setCertifications(data.certifications || []);
        setDesign(data.resume.designConfigJson || DEFAULT_RESUME_DESIGN_CONFIG);
        setSummary(data.resume.tailoredSummary || "");
        setSkills(data.resume.selectedSkills || []);
        setExperiences(data.resume.selectedBulletsJson || []);
        setDirty(false);
      })
      .catch(() => {
        if (active) showToast("Failed to load resume design.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeId]);

  const markDesign = useCallback((next: ResumeDesignConfig) => {
    setDesign(next);
    setDirty(true);
  }, []);

  const updatedAtLabel = useMemo(() => {
    const d = updatedAt ? new Date(updatedAt) : new Date();
    return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }, [updatedAt]);

  const payload: BuilderPayload | null = useMemo(() => {
    if (!profile) return null;
    return {
      profile,
      education,
      certifications,
      tailoredSummary: summary,
      selectedSkills: skills,
      experiences,
      design,
      updatedAtLabel,
    };
  }, [
    profile,
    education,
    certifications,
    summary,
    skills,
    experiences,
    design,
    updatedAtLabel,
  ]);

  const atsSafety = useMemo(() => {
    const hasSelectedBullets = experiences.some(
      (e) => e.enabled && e.bullets.some((b) => b.enabled)
    );
    return evaluateAtsSafety(design, {
      hasEmail: Boolean(profile?.email),
      skillsCount: skills.length,
      hasSelectedBullets,
    });
  }, [design, profile, skills, experiences]);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/resumes/${resumeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tailoredSummary: summary,
          selectedSkills: skills,
          selectedBulletsJson: experiences,
          designConfigJson: design,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setVersionNumber(data.resume.versionNumber);
      setUpdatedAt(data.resume.updatedAt);
      setDirty(false);
      showToast(`Saved Resume Design (v${data.resume.versionNumber}).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadPdf() {
    if (!payload) return;
    setDownloading(true);
    try {
      const filename = await downloadResumePdf(payload, companyName, roleTitle);
      showToast(`Downloaded ${filename}`);
    } catch (err) {
      console.error(err);
      showToast("Failed to generate ATS PDF.", "error");
    } finally {
      setDownloading(false);
    }
  }

  function handleResetDefaults() {
    markDesign({ ...DEFAULT_RESUME_DESIGN_CONFIG });
    showToast("Reset layout & styling to Compact ATS defaults.", "info");
  }

  function handleCancel() {
    if (dirty) {
      const ok = window.confirm(
        "You have unsaved changes in the Resume Builder. Leave anyway?"
      );
      if (!ok) return;
    }
    router.push("/applications");
  }

  if (loading) {
    return (
      <div className="h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-500">
        Loading Resume Builder...
      </div>
    );
  }

  if (notFoundErr || !payload) {
    return (
      <div className="h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-xl font-bold text-slate-900">Resume not found</h1>
        <p className="text-sm text-slate-600">
          This resume draft does not exist or belongs to another account.
        </p>
        <Link
          href="/applications"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Applications
        </Link>
      </div>
    );
  }

  const tabs: Array<{ id: BuilderTab; label: string; icon: React.ElementType }> = [
    { id: "layout", label: "Layout", icon: LayoutTemplate },
    { id: "sections", label: "Sections", icon: ListTree },
    { id: "styling", label: "Styling", icon: Palette },
    { id: "header_footer", label: "Header", icon: PanelTop },
  ];

  return (
    <div className="h-screen flex flex-col bg-slate-200/70 overflow-hidden">
      {/* Top Action Bar (Reference Screenshot UX) */}
      <header className="no-print h-16 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Back to applications"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                Resume Builder
              </h1>
              <span className="hidden md:inline-block rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 truncate max-w-[260px]">
                {companyName} — {roleTitle}
              </span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                v{versionNumber}
                {dirty ? "*" : ""}
              </span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAtsTooltip((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                    atsSafety.overall === "pass"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-700"
                  }`}
                >
                  {atsSafety.overall === "pass" ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <AlertTriangle className="w-3 h-3" />
                  )}
                  <span className="hidden sm:inline">
                    {atsSafety.overall === "pass" ? "ATS-Safe" : "ATS Check"}
                  </span>
                </button>
                {showAtsTooltip && (
                  <div className="absolute left-0 top-8 w-72 rounded-xl border border-slate-200 bg-white shadow-xl p-3 z-50 space-y-1.5">
                    <p className="text-xs font-bold text-slate-900 mb-1">
                      ATS Readability Checks
                    </p>
                    {atsSafety.checks.map((c) => (
                      <div key={c.id} className="text-[11px] flex items-start gap-1.5">
                        <span
                          className={
                            c.status === "pass" ? "text-emerald-600" : "text-amber-600"
                          }
                        >
                          {c.status === "pass" ? "✓" : "⚠"}
                        </span>
                        <div>
                          <span className="font-semibold text-slate-800">{c.label}</span>
                          <p className="text-slate-500">{c.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save Design"}
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? "Exporting..." : "Download ATS PDF"}
          </button>
        </div>
      </header>

      {/* Mobile pane toggle */}
      <div className="no-print lg:hidden bg-white border-b border-slate-200 px-4 py-2 flex gap-2">
        <button
          type="button"
          onClick={() => setMobilePane("controls")}
          className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
            mobilePane === "controls"
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          Design Controls
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("preview")}
          className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
            mobilePane === "preview"
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          Live PDF Preview
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Control Panel */}
        <aside
          className={`no-print w-full lg:w-[360px] shrink-0 bg-white border-r border-slate-200 flex flex-col ${
            mobilePane === "controls" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="px-4 pt-3 pb-2 border-b border-slate-100">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Resume Design Controls
            </p>
          </div>
          <div className="grid grid-cols-4 border-b border-slate-200">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2.5 flex flex-col items-center gap-1 text-[11px] font-semibold border-b-2 transition ${
                    active
                      ? "border-indigo-600 text-indigo-700 bg-indigo-50/40"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "layout" && (
              <LayoutTab config={design} onChange={markDesign} />
            )}
            {activeTab === "sections" && (
              <SectionsTab
                config={design}
                summary={summary}
                skills={skills}
                experiences={experiences}
                onConfigChange={markDesign}
                onSummaryChange={(next) => {
                  setSummary(next);
                  setDirty(true);
                }}
                onSkillsChange={(next) => {
                  setSkills(next);
                  setDirty(true);
                }}
                onExperiencesChange={(next) => {
                  setExperiences(next);
                  setDirty(true);
                }}
              />
            )}
            {activeTab === "styling" && (
              <StylingTab config={design} onChange={markDesign} />
            )}
            {activeTab === "header_footer" && (
              <HeaderFooterTab config={design} onChange={markDesign} />
            )}
          </div>
        </aside>

        {/* Right Live Printable Paper Canvas */}
        <main
          className={`flex-1 overflow-auto p-6 flex flex-col items-center gap-4 ${
            mobilePane === "preview" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="no-print flex flex-wrap items-center justify-center gap-3">
            <div className="rounded-full bg-white border border-slate-300 shadow-sm px-4 py-1.5 text-xs font-medium text-slate-700">
              Live Printable PDF Sheet Preview ({design.pageSize === "A4" ? "A4 Portrait" : 'Letter 8.5" × 11"'}) •{" "}
              <span className="font-semibold text-emerald-700">
                Est. {estimatedPages} page{estimatedPages === 1 ? "" : "s"}
              </span>
            </div>
            <div className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-300 shadow-sm px-2 py-1">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-semibold text-slate-700 w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <ResumePaperPreview
            payload={payload}
            zoom={zoom}
            onEstimatedPagesChange={setEstimatedPages}
          />
        </main>
      </div>
    </div>
  );
}
