"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Search,
  Plus,
  Download,
  ExternalLink,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";

type AppStatus = "DRAFT" | "APPLIED" | "INTERVIEWING" | "OFFER" | "REJECTED";

interface ApplicationRow {
  id: string;
  companyName: string;
  roleTitle: string;
  baselineScore: number | null;
  tailoredScore: number | null;
  scoreDelta: number | null;
  status: AppStatus;
  createdAt: string;
  updatedAt: string;
  generatedResume: {
    id: string;
    versionNumber: number;
  } | null;
}

interface Summary {
  total: number;
  byStatus: Record<string, number>;
  avgBaseline: number | null;
  avgTailored: number | null;
  avgImprovement: number | null;
}

const STATUS_STYLES: Record<AppStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  APPLIED: "bg-blue-50 text-blue-700 border-blue-200",
  INTERVIEWING: "bg-amber-50 text-amber-800 border-amber-200",
  OFFER: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
};

export default function ApplicationsPage() {
  const { showToast } = useToast();
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sort, setSort] = useState("newest");

  const [deleteTarget, setDeleteTarget] = useState<ApplicationRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadApplications() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      params.set("sort", sort);

      const res = await fetch(`/api/applications?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Load failed");
      setApplications(data.applications || []);
      setSummary(data.summary || null);
    } catch {
      showToast("Failed to load applications.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, sort]);

  async function handleStatusChange(app: ApplicationRow, nextStatus: AppStatus) {
    const prev = app.status;
    setApplications((list) =>
      list.map((item) =>
        item.id === app.id ? { ...item, status: nextStatus } : item
      )
    );
    try {
      const res = await fetch(`/api/applications/${app.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Update failed");
      showToast(`${app.companyName} moved to ${nextStatus}.`);
      loadApplications();
    } catch {
      setApplications((list) =>
        list.map((item) => (item.id === app.id ? { ...item, status: prev } : item))
      );
      showToast("Failed to update status.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/applications/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      showToast(`Deleted "${deleteTarget.companyName} — ${deleteTarget.roleTitle}".`);
      setDeleteTarget(null);
      await loadApplications();
    } catch {
      showToast("Failed to delete application.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Application &amp; Resume Version Tracker
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Reopen any saved resume version in the Builder, track statuses, or export real ATS benchmark metrics.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              window.location.assign("/api/applications/export?format=csv");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              window.location.assign("/api/applications/export?format=json");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <Link
            href="/tailor"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            Tailor New Resume
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500">Total Saved</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{summary.total}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500">Avg. ATS Gain</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1 flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              {summary.avgImprovement !== null
                ? `${summary.avgImprovement >= 0 ? "+" : ""}${summary.avgImprovement}%`
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500">Applied</p>
            <p className="text-2xl font-bold text-blue-700 mt-1">
              {summary.byStatus.APPLIED || 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500">Interviewing</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">
              {summary.byStatus.INTERVIEWING || 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500">Offers</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">
              {summary.byStatus.OFFER || 0}
            </p>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "DRAFT", "APPLIED", "INTERVIEWING", "OFFER", "REJECTED"].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
                  statusFilter === st
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {st === "ALL" ? "All" : st[0] + st.slice(1).toLowerCase()}
              </button>
            )
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") loadApplications();
              }}
              placeholder="Search company or role..."
              aria-label="Search applications"
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort applications"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="newest">Newest</option>
            <option value="score_desc">Highest Score</option>
            <option value="company">Company A–Z</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="h-48 bg-slate-200 rounded-2xl animate-pulse" />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No tailored applications yet"
          description="Paste a Job Description in Tailor Resume to generate your first scored resume snapshot and track it here."
          action={
            <Link
              href="/tailor"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              Tailor Your First Resume
            </Link>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Company &amp; Role</th>
                <th className="px-4 py-3">ATS Score (Before → After)</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">
                      {app.companyName}
                    </div>
                    <div className="text-xs text-slate-500">{app.roleTitle}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium">
                      <span className="text-slate-500">
                        {app.baselineScore ?? "—"}%
                      </span>
                      <span className="text-slate-400">→</span>
                      <span className="font-bold text-indigo-700">
                        {app.tailoredScore ?? "—"}%
                      </span>
                      {app.scoreDelta !== null && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                            app.scoreDelta >= 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {app.scoreDelta >= 0 ? "+" : ""}
                          {app.scoreDelta}%
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                    v{app.generatedResume?.versionNumber ?? 1}
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`Status for ${app.companyName}`}
                      value={app.status}
                      onChange={(e) =>
                        handleStatusChange(app, e.target.value as AppStatus)
                      }
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        STATUS_STYLES[app.status]
                      }`}
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="APPLIED">Applied</option>
                      <option value="INTERVIEWING">Interviewing</option>
                      <option value="OFFER">Offer</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(app.updatedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {app.generatedResume && (
                        <Link
                          href={`/builder/${app.generatedResume.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open Builder
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(app)}
                        aria-label={`Delete ${app.companyName}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Saved Application?"
        message={`Deleting "${deleteTarget?.companyName} — ${deleteTarget?.roleTitle}" will also permanently remove its saved Resume Builder design. Your Master Career Vault stays untouched.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
