"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  ListChecks,
  Tags,
  FileText,
  TrendingUp,
  ArrowRight,
  Sparkles,
  UserCircle,
} from "lucide-react";

interface DashboardStats {
  totalExperiences: number;
  experiencesByType: { JOB: number; INTERN: number; PROJECT: number };
  totalBullets: number;
  indexedBullets: number;
  uniqueSkillsCount: number;
  educationCount: number;
  certificationCount: number;
  tailoredResumesCount: number;
  averageBaselineScore: number | null;
  averageTailoredScore: number | null;
  averageScoreGain: number | null;
  profileCompleteness: number;
  skillProofBreakdown: Array<{ label: string; count: number }>;
  recentApplications: Array<{
    id: string;
    companyName: string;
    roleTitle: string;
    baselineScore: number | null;
    tailoredScore: number | null;
    status: string;
    generatedResume: { id: string; versionNumber: number } | null;
  }>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-2xl" />
          ))}
        </div>
        <div className="h-64 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  const maxSkill = Math.max(1, ...stats.skillProofBreakdown.map((s) => s.count));

  const kpis = [
    {
      label: "Experiences Logged",
      value: stats.totalExperiences,
      sub: `${stats.experiencesByType.JOB} Job • ${stats.experiencesByType.INTERN} Intern • ${stats.experiencesByType.PROJECT} Project`,
      icon: Briefcase,
    },
    {
      label: "STAR Work Bullets",
      value: stats.totalBullets,
      sub: `${stats.indexedBullets} semantically indexed`,
      icon: ListChecks,
    },
    {
      label: "Unique Skills",
      value: stats.uniqueSkillsCount,
      sub: "Verified across vault bullets",
      icon: Tags,
    },
    {
      label: "Tailored Resumes",
      value: stats.tailoredResumesCount,
      sub: "Saved in Application Tracker",
      icon: FileText,
    },
    {
      label: "Avg. ATS Match",
      value:
        stats.averageTailoredScore !== null
          ? `${stats.averageTailoredScore}%`
          : "—",
      sub:
        stats.averageScoreGain !== null
          ? `${stats.averageScoreGain >= 0 ? "+" : ""}${stats.averageScoreGain}% vs. baseline`
          : "Run Tailor Resume to measure",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Career Vault Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">
            Live overview of your verified career achievements, skill evidence, and ATS match performance.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium bg-white border border-slate-200 rounded-full px-3.5 py-1.5">
          <span>Profile Completeness:</span>
          <span className="font-bold text-indigo-700">{stats.profileCompleteness}%</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                <Icon className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">{kpi.value}</div>
              <p className="mt-1 text-[11px] text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Skill Proof Breakdown */}
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Skill Proof Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Click any skill to inspect matching STAR achievements in your vault.
              </p>
            </div>
            <Link
              href="/vault"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Open Vault <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {stats.skillProofBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No skill tags logged yet. Add work bullets inside your Career Vault to see skill proof bars here.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.skillProofBreakdown.map((item) => {
                const widthPct = Math.max(8, Math.round((item.count / maxSkill) * 100));
                return (
                  <Link
                    key={item.label}
                    href={`/vault?q=${encodeURIComponent(item.label)}`}
                    className="block group"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-800 group-hover:text-indigo-600">
                        {item.label}
                      </span>
                      <span className="text-slate-500">
                        {item.count} achievement{item.count === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 group-hover:bg-indigo-500 transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Actions & Recent Resumes */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
            <Link
              href="/tailor"
              className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-sm font-semibold text-indigo-800 hover:bg-indigo-100 transition"
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Tailor Resume for a JD
            </Link>
            <Link
              href="/vault"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <Briefcase className="w-4 h-4 text-slate-500" />
              Add Work Bullet / Project
            </Link>
            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <UserCircle className="w-4 h-4 text-slate-500" />
              Update Profile &amp; Degrees
            </Link>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Tailored Resumes
              </h2>
              <Link
                href="/applications"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View all
              </Link>
            </div>
            {stats.recentApplications.length === 0 ? (
              <p className="text-xs text-slate-500">
                No tailored resumes yet. Paste a Job Description in Tailor Resume to create your first version.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {stats.recentApplications.map((app) => (
                  <li key={app.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {app.companyName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{app.roleTitle}</p>
                    </div>
                    {app.generatedResume ? (
                      <Link
                        href={`/builder/${app.generatedResume.id}`}
                        className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                      >
                        Builder
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
