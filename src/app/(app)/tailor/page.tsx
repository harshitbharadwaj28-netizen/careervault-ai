"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Wand2,
  TrendingUp,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

interface ParsedJD {
  requiredSkills: string[];
  preferredSkills: string[];
  softSkills: string[];
  responsibilities: string[];
  seniority: string;
  keyActionVerbs: string[];
}

interface ATSScoreResult {
  score: number;
  requiredMatched: string[];
  requiredMissing: string[];
  preferredMatched: string[];
  preferredMissing: string[];
  breakdown: {
    requiredCoverage: number;
    preferredCoverage: number;
    semanticOrKeyword: number;
  };
}

interface RankedBullet {
  id: string;
  experienceId: string;
  actionText: string;
  metricText: string | null;
  skillTags: string[];
  fullText: string;
  relevanceScore: number;
  scoringMode: "hybrid" | "keyword_fallback";
  matchedSkills: string[];
  autoSelected: boolean;
}

interface RankedExperience {
  id: string;
  type: "JOB" | "INTERN" | "PROJECT";
  title: string;
  organization: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  url: string | null;
  bullets: RankedBullet[];
}

const SAMPLE_BACKEND_JD = `Role: Junior Backend Developer Intern
We are seeking a Backend Developer Intern skilled in Node.js, PostgreSQL, SQL, and REST API design to help scale our internal analytics platform.
Responsibilities:
- Design and maintain secure REST API endpoints using Node.js, TypeScript, and Prisma ORM.
- Optimize PostgreSQL queries, indexing, and relational database schemas for high throughput.
- Implement JWT authentication, input validation, and automated unit tests.
Preferred / Bonus Skills:
- Experience with CI/CD, GitHub Actions, Docker, and performance tuning.`;

const SAMPLE_FRONTEND_JD = `Role: Frontend Developer Intern (React / Next.js)
We are looking for a Frontend Developer Intern passionate about building fast, accessible web interfaces with React, Next.js, TypeScript, and Tailwind CSS.
Responsibilities:
- Build responsive dashboards, interactive forms, and reusable React components.
- Optimize Core Web Vitals, accessibility, and mobile-first UX.
- Collaborate with backend engineers consuming REST APIs and writing automated frontend tests.
Preferred / Bonus Skills:
- Experience with Git, Vercel deployments, and UI/UX prototyping.`;

interface TailorDraftState {
  companyName: string;
  roleTitle: string;
  rawJD: string;
  parsedJD: ParsedJD | null;
  scoringMode: "hybrid" | "keyword_fallback" | null;
  analysisWarning: string | null;
  rewriteWarning: string | null;
  baselineAts: ATSScoreResult | null;
  currentAts: ATSScoreResult | null;
  rankedExperiences: RankedExperience[];
  selectedIds: Record<string, boolean>;
  tailoredTexts: Record<string, string>;
  bulletWarnings: Record<string, string[]>;
  tailoredSummary: string;
  selectedSkills: string[];
  hasRewritten: boolean;
  savedAt: string;
}

function getDraftStorageKey(userId: string) {
  return `careervault:tailor-draft:${userId}`;
}

export default function TailorPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [userId, setUserId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [rawJD, setRawJD] = useState("");

  const [analyzing, setAnalyzing] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [parsedJD, setParsedJD] = useState<ParsedJD | null>(null);
  const [scoringMode, setScoringMode] = useState<"hybrid" | "keyword_fallback" | null>(null);
  const [analysisWarning, setAnalysisWarning] = useState<string | null>(null);
  const [rewriteWarning, setRewriteWarning] = useState<string | null>(null);

  const [baselineAts, setBaselineAts] = useState<ATSScoreResult | null>(null);
  const [currentAts, setCurrentAts] = useState<ATSScoreResult | null>(null);

  const [rankedExperiences, setRankedExperiences] = useState<RankedExperience[]>([]);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [tailoredTexts, setTailoredTexts] = useState<Record<string, string>>({});
  const [bulletWarnings, setBulletWarnings] = useState<Record<string, string[]>>({});
  const [tailoredSummary, setTailoredSummary] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [hasRewritten, setHasRewritten] = useState(false);

  const hasDraftContent = Boolean(
    companyName.trim() || roleTitle.trim() || rawJD.trim() || parsedJD
  );

  // 1. Identify current user and restore their scoped draft from localStorage
  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const uid: string | null = data?.user?.id ?? null;
        setUserId(uid);

        if (uid) {
          try {
            const raw = window.localStorage.getItem(getDraftStorageKey(uid));
            if (raw) {
              const draft = JSON.parse(raw) as Partial<TailorDraftState>;
              setCompanyName(draft.companyName ?? "");
              setRoleTitle(draft.roleTitle ?? "");
              setRawJD(draft.rawJD ?? "");
              setParsedJD(draft.parsedJD ?? null);
              setScoringMode(draft.scoringMode ?? null);
              setAnalysisWarning(draft.analysisWarning ?? null);
              setRewriteWarning(draft.rewriteWarning ?? null);
              setBaselineAts(draft.baselineAts ?? null);
              setCurrentAts(draft.currentAts ?? null);
              setRankedExperiences(
                Array.isArray(draft.rankedExperiences) ? draft.rankedExperiences : []
              );
              setSelectedIds(draft.selectedIds ?? {});
              setTailoredTexts(draft.tailoredTexts ?? {});
              setBulletWarnings(draft.bulletWarnings ?? {});
              setTailoredSummary(draft.tailoredSummary ?? "");
              setSelectedSkills(
                Array.isArray(draft.selectedSkills) ? draft.selectedSkills : []
              );
              setHasRewritten(Boolean(draft.hasRewritten));
              if (draft.savedAt) {
                setDraftSavedAt(draft.savedAt);
              }
            }
          } catch {
            // Ignore malformed storage entry
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setHydrated(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // 2. Auto-save user-scoped draft whenever form or analysis state changes
  useEffect(() => {
    if (!hydrated || !userId) return;
    const storageKey = getDraftStorageKey(userId);

    if (!hasDraftContent) {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
      setDraftSavedAt(null);
      return;
    }

    const timer = window.setTimeout(() => {
      try {
        const savedAt = new Date().toISOString();
        const draft: TailorDraftState = {
          companyName,
          roleTitle,
          rawJD,
          parsedJD,
          scoringMode,
          analysisWarning,
          rewriteWarning,
          baselineAts,
          currentAts,
          rankedExperiences,
          selectedIds,
          tailoredTexts,
          bulletWarnings,
          tailoredSummary,
          selectedSkills,
          hasRewritten,
          savedAt,
        };
        window.localStorage.setItem(storageKey, JSON.stringify(draft));
        setDraftSavedAt(savedAt);
      } catch {
        // Ignore quota exceeded / private mode errors gracefully
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [
    hydrated,
    userId,
    hasDraftContent,
    companyName,
    roleTitle,
    rawJD,
    parsedJD,
    scoringMode,
    analysisWarning,
    rewriteWarning,
    baselineAts,
    currentAts,
    rankedExperiences,
    selectedIds,
    tailoredTexts,
    bulletWarnings,
    tailoredSummary,
    selectedSkills,
    hasRewritten,
  ]);

  const clearDraft = useCallback(
    (notify = true) => {
      setCompanyName("");
      setRoleTitle("");
      setRawJD("");
      setParsedJD(null);
      setScoringMode(null);
      setAnalysisWarning(null);
      setRewriteWarning(null);
      setBaselineAts(null);
      setCurrentAts(null);
      setRankedExperiences([]);
      setSelectedIds({});
      setTailoredTexts({});
      setBulletWarnings({});
      setTailoredSummary("");
      setSelectedSkills([]);
      setHasRewritten(false);
      setDraftSavedAt(null);

      if (userId) {
        try {
          window.localStorage.removeItem(getDraftStorageKey(userId));
        } catch {
          // Ignore storage errors
        }
      }
      if (notify) {
        showToast("Draft cleared — ready for a new Job Description.", "info");
      }
    },
    [userId, showToast]
  );

  const selectedBulletIds = useMemo(
    () => Object.entries(selectedIds).filter(([, v]) => v).map(([k]) => k),
    [selectedIds]
  );

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setAnalyzing(true);
    setAnalysisWarning(null);
    setRewriteWarning(null);
    setHasRewritten(false);

    try {
      const res = await fetch("/api/tailor/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, roleTitle, rawJD }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");

      setParsedJD(data.parsedJD);
      setScoringMode(data.scoringMode);
      setAnalysisWarning(data.warning || null);
      setBaselineAts(data.baselineAts);
      setCurrentAts(data.handPickedAts);
      setRankedExperiences(data.rankedExperiences);
      setSelectedSkills(data.allVaultSkills || []);

      const nextSelected: Record<string, boolean> = {};
      const nextTexts: Record<string, string> = {};
      for (const exp of data.rankedExperiences as RankedExperience[]) {
        for (const b of exp.bullets) {
          nextSelected[b.id] = b.autoSelected;
          nextTexts[b.id] = b.fullText;
        }
      }
      setSelectedIds(nextSelected);
      setTailoredTexts(nextTexts);
      setBulletWarnings({});
      setTailoredSummary(
        `${roleTitle} candidate experienced in ${(data.allVaultSkills || []).slice(0, 5).join(", ")}, committed to building reliable, measurable software.`
      );
      showToast("JD analyzed and top matching bullets hand-picked.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Analysis failed", "error");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleRewrite() {
    if (!parsedJD || selectedBulletIds.length === 0) {
      showToast("Select at least 1 bullet to tailor.", "warning");
      return;
    }

    setRewriting(true);
    setRewriteWarning(null);

    try {
      const res = await fetch("/api/tailor/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          roleTitle,
          parsedJD,
          selectedBulletIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Rewrite failed");

      setTailoredSummary(data.tailoredSummary);
      setSelectedSkills(data.prioritizedSkills);
      setCurrentAts(data.tailoredAts);
      setRewriteWarning(data.warning || null);
      setHasRewritten(true);

      const nextTexts = { ...tailoredTexts };
      const nextWarnings: Record<string, string[]> = {};
      for (const item of data.rewrittenBullets) {
        nextTexts[item.bulletId] = item.tailoredText;
        if (item.warnings?.length) nextWarnings[item.bulletId] = item.warnings;
      }
      setTailoredTexts(nextTexts);
      setBulletWarnings(nextWarnings);

      showToast(
        data.aiUnavailable
          ? "AI unavailable — verified original bullets preserved."
          : "Selected bullets polished with zero-fabrication checks!",
        data.aiUnavailable ? "warning" : "success"
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Rewrite failed", "error");
    } finally {
      setRewriting(false);
    }
  }

  async function handleSaveToBuilder() {
    if (!parsedJD || !baselineAts || !currentAts) return;
    setSaving(true);
    try {
      const snapshot = rankedExperiences.map((exp) => ({
        experienceId: exp.id,
        type: exp.type,
        title: exp.title,
        organization: exp.organization,
        location: exp.location,
        startDate: exp.startDate,
        endDate: exp.endDate,
        isCurrent: exp.isCurrent,
        url: exp.url,
        enabled: exp.bullets.some((b) => selectedIds[b.id]),
        bullets: exp.bullets.map((b) => ({
          bulletId: b.id,
          originalText: b.fullText,
          tailoredText: tailoredTexts[b.id] ?? b.fullText,
          enabled: Boolean(selectedIds[b.id]),
          relevanceScore: b.relevanceScore,
          warnings: bulletWarnings[b.id] || [],
        })),
      }));

      const res = await fetch("/api/tailor/save-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          roleTitle,
          rawJD,
          parsedJD,
          baselineScore: baselineAts.score,
          tailoredScore: currentAts.score,
          tailoredSummary,
          selectedSkills,
          selectedBulletsJson: snapshot,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save draft");
      if (userId) {
        try {
          window.localStorage.removeItem(getDraftStorageKey(userId));
        } catch {
          // Ignore storage errors
        }
      }
      setDraftSavedAt(null);
      showToast("Draft saved! Opening Resume Builder...");
      router.push(`/builder/${data.resumeId}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save draft", "error");
      setSaving(false);
    }
  }

  const scoreDelta =
    baselineAts && currentAts ? currentAts.score - baselineAts.score : null;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-indigo-600" />
            Tailor Resume to Job Description
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Paste a target JD to mathematically rank your verified bullets, inspect honest skill gaps, polish wording without fabrication, and launch the live Resume Builder.
          </p>
        </div>

        {(hasDraftContent || draftSavedAt) && (
          <div className="flex items-center gap-2 shrink-0">
            {draftSavedAt && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Draft auto-saved{" "}
                <span className="text-emerald-600/80">
                  {new Date(draftSavedAt).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={() => clearDraft(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear / New JD
            </button>
          </div>
        )}
      </div>

      {/* Step 1: JD Intake */}
      <form
        onSubmit={handleAnalyze}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Step 1 — Target Role &amp; Job Description
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCompanyName("ABC Tech Systems");
                setRoleTitle("Junior Backend Developer Intern");
                setRawJD(SAMPLE_BACKEND_JD);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Load Sample Backend JD
            </button>
            <button
              type="button"
              onClick={() => {
                setCompanyName("Nova Web Labs");
                setRoleTitle("Frontend Developer Intern");
                setRawJD(SAMPLE_FRONTEND_JD);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Load Sample Frontend JD
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="t-company" className="block text-sm font-medium text-slate-700 mb-1">
              Company Name
            </label>
            <input
              id="t-company"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g., ABC Tech Systems"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label htmlFor="t-role" className="block text-sm font-medium text-slate-700 mb-1">
              Target Role Title
            </label>
            <input
              id="t-role"
              required
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g., Backend Developer Intern"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="t-jd" className="block text-sm font-medium text-slate-700 mb-1">
            Paste Raw Job Description
          </label>
          <textarea
            id="t-jd"
            required
            rows={6}
            value={rawJD}
            onChange={(e) => setRawJD(e.target.value)}
            placeholder="Paste the full job description here..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <button
          type="submit"
          disabled={analyzing}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition"
        >
          <Sparkles className="w-4 h-4" />
          {analyzing ? "Analyzing & Ranking Vault..." : "Analyze & Match My Vault"}
        </button>
      </form>

      {/* Step 2: Scores & Skill Gaps */}
      {parsedJD && baselineAts && currentAts && (
        <>
          {(analysisWarning || rewriteWarning) && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                {analysisWarning && <p>{analysisWarning}</p>}
                {rewriteWarning && <p>{rewriteWarning}</p>}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* ATS Match Comparison */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-indigo-600" />
                  ATS Match Score
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                  {scoringMode === "hybrid" ? "70/30 Hybrid" : "Keyword Fallback"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-center">
                  <p className="text-[11px] font-medium text-slate-500">Baseline (Before)</p>
                  <p className="text-3xl font-bold text-slate-700 mt-1">{baselineAts.score}%</p>
                </div>
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3.5 text-center">
                  <p className="text-[11px] font-medium text-indigo-700">
                    {hasRewritten ? "Tailored (After)" : "Hand-Picked"}
                  </p>
                  <p className="text-3xl font-bold text-indigo-700 mt-1">{currentAts.score}%</p>
                </div>
              </div>

              {scoreDelta !== null && (
                <p
                  className={`text-xs font-semibold text-center rounded-lg py-1.5 ${
                    scoreDelta >= 0
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  Change vs. Baseline: {scoreDelta >= 0 ? "+" : ""}
                  {scoreDelta} points
                </p>
              )}

              <div className="text-[11px] text-slate-500 space-y-1 pt-1 border-t border-slate-100">
                <div className="flex justify-between">
                  <span>Required Skill Coverage (50%)</span>
                  <strong>{currentAts.breakdown.requiredCoverage}%</strong>
                </div>
                <div className="flex justify-between">
                  <span>Preferred Skill Coverage (20%)</span>
                  <strong>{currentAts.breakdown.preferredCoverage}%</strong>
                </div>
                <div className="flex justify-between">
                  <span>Semantic / Keyword Match (30%)</span>
                  <strong>{currentAts.breakdown.semanticOrKeyword}%</strong>
                </div>
              </div>
            </section>

            {/* Skill Gap Transparency */}
            <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  Skill Gap Transparency
                </h2>
                <span className="text-xs text-slate-500">Seniority: {parsedJD.seniority}</span>
              </div>

              <div>
                <p className="text-xs font-semibold text-emerald-700 mb-2 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Matched Skills (Verified in Your Vault)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[...currentAts.requiredMatched, ...currentAts.preferredMatched].length === 0 ? (
                    <span className="text-xs text-slate-400">No direct matches detected yet.</span>
                  ) : (
                    Array.from(
                      new Set([...currentAts.requiredMatched, ...currentAts.preferredMatched])
                    ).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                      >
                        ✓ {skill}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-amber-700 mb-2 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" />
                  Missing Skills (Honest Gaps — Never Fabricated)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[...currentAts.requiredMissing, ...currentAts.preferredMissing].length === 0 ? (
                    <span className="text-xs text-emerald-700">Great match — zero missing JD skills!</span>
                  ) : (
                    Array.from(
                      new Set([...currentAts.requiredMissing, ...currentAts.preferredMissing])
                    ).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-800"
                      >
                        {skill}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Step 3: Hand-Picker & Side-by-Side Diff */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Step 2 — Hand-Picked Bullets &amp; Side-by-Side Diff ({selectedBulletIds.length} selected)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Toggle checkboxes to include/exclude bullets, polish with 1 batched AI call, then edit freely before opening the Resume Builder.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRewrite}
                  disabled={rewriting || selectedBulletIds.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                >
                  <Wand2 className="w-4 h-4" />
                  {rewriting
                    ? "Polishing..."
                    : "Tailor Selected Bullets with AI"}
                </button>
                <button
                  type="button"
                  onClick={handleSaveToBuilder}
                  disabled={saving || selectedBulletIds.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Saving Draft..." : "Save & Open in Resume Builder"}
                  {!saving && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Tailored Summary */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <label htmlFor="tailored-summary" className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Tailored Professional Summary
              </label>
              <textarea
                id="tailored-summary"
                rows={2}
                value={tailoredSummary}
                onChange={(e) => setTailoredSummary(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            {/* Ranked Experiences & Bullets */}
            <div className="space-y-4">
              {rankedExperiences.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-xl border border-slate-200 overflow-hidden"
                >
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold text-slate-900">
                        {exp.title}
                      </span>
                      <span className="text-xs text-slate-500 ml-2">
                        {exp.organization}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {exp.bullets.filter((b) => selectedIds[b.id]).length} / {exp.bullets.length} selected
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {exp.bullets.map((b) => {
                      const checked = Boolean(selectedIds[b.id]);
                      const warnings = bulletWarnings[b.id] || [];
                      return (
                        <div
                          key={b.id}
                          className={`p-4 transition ${
                            checked ? "bg-white" : "bg-slate-50/70 opacity-70"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedIds((prev) => ({
                                  ...prev,
                                  [b.id]: e.target.checked,
                                }))
                              }
                              aria-label={`Include bullet ${b.id}`}
                              className="mt-1 rounded border-slate-300 text-indigo-600"
                            />
                            <div className="flex-1 space-y-2 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    b.relevanceScore >= 65
                                      ? "bg-emerald-50 text-emerald-700"
                                      : b.relevanceScore >= 35
                                      ? "bg-indigo-50 text-indigo-700"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {b.relevanceScore}% match
                                </span>
                                {b.matchedSkills.slice(0, 4).map((s) => (
                                  <span
                                    key={s}
                                    className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>

                              {checked && hasRewritten ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                                    <p className="text-[10px] font-semibold uppercase text-slate-500 mb-1">
                                      Original Verified Bullet
                                    </p>
                                    <p className="text-xs text-slate-700 leading-relaxed">
                                      {b.fullText}
                                    </p>
                                  </div>
                                  <div className="rounded-lg bg-indigo-50/40 border border-indigo-200 p-2.5 space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <p className="text-[10px] font-semibold uppercase text-indigo-700">
                                        Tailored Bullet (Editable)
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTailoredTexts((prev) => ({
                                            ...prev,
                                            [b.id]: b.fullText,
                                          }));
                                          setBulletWarnings((prev) => ({
                                            ...prev,
                                            [b.id]: [],
                                          }));
                                        }}
                                        className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-600 hover:text-indigo-700"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        Revert
                                      </button>
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={tailoredTexts[b.id] ?? b.fullText}
                                      onChange={(e) =>
                                        setTailoredTexts((prev) => ({
                                          ...prev,
                                          [b.id]: e.target.value,
                                        }))
                                      }
                                      className="w-full rounded border border-indigo-200 bg-white px-2 py-1.5 text-xs text-slate-900"
                                    />
                                    {warnings.length > 0 && (
                                      <div className="rounded bg-amber-50 border border-amber-200 px-2 py-1 text-[11px] text-amber-800">
                                        ⚠ {warnings.join(" ")}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <p className="text-sm text-slate-800 leading-relaxed">
                                  {b.fullText}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
