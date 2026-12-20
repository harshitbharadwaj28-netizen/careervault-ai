"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Briefcase,
  Plus,
  Pencil,
  Trash2,
  Search,
  ChevronDown,
  ChevronUp,
  Sparkles,
  CheckCircle2,
  Clock,
  ExternalLink,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";

interface WorkBulletItem {
  id: string;
  experienceId: string;
  actionText: string;
  metricText: string | null;
  skillTags: string[];
  hasEmbedding: boolean;
  embeddingModel: string | null;
}

interface ExperienceItem {
  id: string;
  type: "JOB" | "INTERN" | "PROJECT";
  title: string;
  organization: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  url: string | null;
  bullets: WorkBulletItem[];
}

const TYPE_META = {
  JOB: { label: "Work Experience", badge: "bg-blue-50 text-blue-700 border-blue-200" },
  INTERN: { label: "Internship", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  PROJECT: { label: "Project", badge: "bg-violet-50 text-violet-700 border-violet-200" },
};

function VaultContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { showToast } = useToast();

  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"ALL" | "JOB" | "INTERN" | "PROJECT">("ALL");
  const [query, setQuery] = useState(initialQuery);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  // Experience modal
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState({
    type: "PROJECT" as "JOB" | "INTERN" | "PROJECT",
    title: "",
    organization: "",
    location: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    url: "",
  });
  const [savingExp, setSavingExp] = useState(false);

  // Bullet modal
  const [bulletModalOpen, setBulletModalOpen] = useState(false);
  const [editingBulletId, setEditingBulletId] = useState<string | null>(null);
  const [targetExpId, setTargetExpId] = useState<string>("");
  const [actionText, setActionText] = useState("");
  const [metricText, setMetricText] = useState("");
  const [skillTags, setSkillTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [savingBullet, setSavingBullet] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "experience" | "bullet";
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadExperiences() {
    setLoading(true);
    try {
      const res = await fetch("/api/experiences");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Load failed");
      const list: ExperienceItem[] = data.experiences || [];
      setExperiences(list);
      setExpanded((prev) => {
        const next = { ...prev };
        for (const item of list) {
          if (next[item.id] === undefined) next[item.id] = true;
        }
        return next;
      });
    } catch {
      showToast("Failed to load Career Vault.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExperiences();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allExistingTags = useMemo(() => {
    const map = new Map<string, string>();
    for (const exp of experiences) {
      for (const b of exp.bullets) {
        for (const t of b.skillTags) {
          const k = t.toLowerCase();
          if (!map.has(k)) map.set(k, t);
        }
      }
    }
    return Array.from(map.values()).sort();
  }, [experiences]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return experiences.filter((exp) => {
      if (tab !== "ALL" && exp.type !== tab) return false;
      if (!q) return true;
      const expMatch =
        exp.title.toLowerCase().includes(q) ||
        exp.organization.toLowerCase().includes(q);
      const bulletMatch = exp.bullets.some(
        (b) =>
          b.actionText.toLowerCase().includes(q) ||
          (b.metricText || "").toLowerCase().includes(q) ||
          b.skillTags.some((t) => t.toLowerCase().includes(q))
      );
      return expMatch || bulletMatch;
    });
  }, [experiences, tab, query]);

  const counts = useMemo(
    () => ({
      ALL: experiences.length,
      JOB: experiences.filter((e) => e.type === "JOB").length,
      INTERN: experiences.filter((e) => e.type === "INTERN").length,
      PROJECT: experiences.filter((e) => e.type === "PROJECT").length,
    }),
    [experiences]
  );

  function openNewExp() {
    setEditingExpId(null);
    setExpForm({
      type: "PROJECT",
      title: "",
      organization: "",
      location: "",
      startDate: "",
      endDate: "",
      isCurrent: false,
      url: "",
    });
    setExpModalOpen(true);
  }

  function openEditExp(exp: ExperienceItem) {
    setEditingExpId(exp.id);
    setExpForm({
      type: exp.type,
      title: exp.title,
      organization: exp.organization,
      location: exp.location || "",
      startDate: exp.startDate,
      endDate: exp.endDate || "",
      isCurrent: exp.isCurrent,
      url: exp.url || "",
    });
    setExpModalOpen(true);
  }

  async function saveExp(e: React.FormEvent) {
    e.preventDefault();
    setSavingExp(true);
    try {
      const url = editingExpId
        ? `/api/experiences/${editingExpId}`
        : "/api/experiences";
      const method = editingExpId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setExpModalOpen(false);
      showToast(editingExpId ? "Experience updated." : "Experience added.");
      await loadExperiences();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save experience", "error");
    } finally {
      setSavingExp(false);
    }
  }

  function openNewBullet(expId: string) {
    setEditingBulletId(null);
    setTargetExpId(expId);
    setActionText("");
    setMetricText("");
    setSkillTags([]);
    setTagDraft("");
    setBulletModalOpen(true);
  }

  function openEditBullet(b: WorkBulletItem) {
    setEditingBulletId(b.id);
    setTargetExpId(b.experienceId);
    setActionText(b.actionText);
    setMetricText(b.metricText || "");
    setSkillTags([...b.skillTags]);
    setTagDraft("");
    setBulletModalOpen(true);
  }

  function addTag(raw: string) {
    const cleaned = raw.trim().replace(/,$/, "");
    if (!cleaned) return;
    if (!skillTags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setSkillTags((prev) => [...prev, cleaned]);
    }
    setTagDraft("");
  }

  async function saveBullet(e: React.FormEvent) {
    e.preventDefault();
    const pendingTag = tagDraft.trim();
    const finalTags = pendingTag
      ? Array.from(new Set([...skillTags, pendingTag]))
      : skillTags;

    setSavingBullet(true);
    try {
      const url = editingBulletId
        ? `/api/bullets/${editingBulletId}`
        : "/api/bullets";
      const method = editingBulletId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experienceId: targetExpId,
          actionText,
          metricText,
          skillTags: finalTags,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setBulletModalOpen(false);
      showToast(
        data.embeddingStatus === "indexed"
          ? "Work bullet saved & semantically indexed."
          : "Work bullet saved (embedding pending — you can re-index later).",
        data.embeddingStatus === "indexed" ? "success" : "warning"
      );
      await loadExperiences();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save bullet", "error");
    } finally {
      setSavingBullet(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpoint =
        deleteTarget.kind === "experience"
          ? `/api/experiences/${deleteTarget.id}`
          : `/api/bullets/${deleteTarget.id}`;
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast(
        deleteTarget.kind === "experience"
          ? "Experience and linked bullets deleted."
          : "Work bullet deleted."
      );
      setDeleteTarget(null);
      await loadExperiences();
    } catch {
      showToast("Delete failed.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Master Career Vault</h1>
          <p className="text-sm text-slate-600 mt-1">
            Log every real job, internship, project, and measurable STAR bullet once. Tailoring picks from here without altering your vault.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewExp}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          Add Experience / Project
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "JOB", label: "Work Experience" },
              { id: "INTERN", label: "Internships" },
              { id: "PROJECT", label: "Projects" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition border ${
                tab === item.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {item.label} ({counts[item.id]})
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by role, skill, or text..."
            aria-label="Search Career Vault"
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-36 bg-slate-200 rounded-2xl" />
          <div className="h-36 bg-slate-200 rounded-2xl" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={experiences.length === 0 ? "Your Career Vault is empty" : "No matching entries"}
          description={
            experiences.length === 0
              ? "Start by adding an internship, job, or academic project, then log your measurable STAR achievements under it."
              : "Try clearing your search query or switching category tabs."
          }
          action={
            experiences.length === 0 ? (
              <button
                type="button"
                onClick={openNewExp}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4" />
                Add Your First Experience
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((exp) => {
            const meta = TYPE_META[exp.type];
            const isOpen = expanded[exp.id] ?? true;
            return (
              <article
                key={exp.id}
                className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
              >
                <div className="px-5 py-4 flex flex-wrap items-start justify-between gap-3 bg-slate-50/60 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [exp.id]: !isOpen }))
                    }
                    className="flex-1 text-left flex items-start gap-3 min-w-0"
                  >
                    <span className="mt-1 text-slate-400">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900 break-words">
                          {exp.title}
                        </h2>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {exp.organization}
                        {exp.location ? ` • ${exp.location}` : ""} • {exp.startDate} –{" "}
                        {exp.isCurrent ? "Present" : exp.endDate || "Present"} •{" "}
                        <strong>{exp.bullets.length}</strong> bullet
                        {exp.bullets.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {exp.url && (
                      <a
                        href={exp.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open experience URL"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openNewBullet(exp.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Bullet
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditExp(exp)}
                      aria-label="Edit experience"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "experience",
                          id: exp.id,
                          label: exp.title,
                        })
                      }
                      aria-label="Delete experience"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="p-5">
                    {exp.bullets.length === 0 ? (
                      <p className="text-sm text-slate-500 italic">
                        No STAR work bullets logged yet. Click &ldquo;Add Bullet&rdquo; above to add achievements.
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {exp.bullets.map((b) => (
                          <li
                            key={b.id}
                            className="rounded-xl border border-slate-200 bg-white p-4 hover:border-indigo-200 transition"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1.5 min-w-0">
                                <p className="text-sm text-slate-900 leading-relaxed break-words">
                                  {b.actionText}
                                </p>
                                {b.metricText && (
                                  <p className="text-xs font-medium text-emerald-700 flex items-center gap-1">
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                    Impact: {b.metricText}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                  {b.skillTags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                      b.hasEmbedding
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-amber-50 text-amber-700"
                                    }`}
                                  >
                                    {b.hasEmbedding ? (
                                      <>
                                        <CheckCircle2 className="w-3 h-3" />
                                        Indexed
                                      </>
                                    ) : (
                                      <>
                                        <Clock className="w-3 h-3" />
                                        Pending Index
                                      </>
                                    )}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditBullet(b)}
                                  aria-label="Edit bullet"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      kind: "bullet",
                                      id: b.id,
                                      label: b.actionText.slice(0, 40),
                                    })
                                  }
                                  aria-label="Delete bullet"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Experience Modal */}
      <Modal
        open={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        title={editingExpId ? "Edit Experience / Project" : "Add Experience / Project"}
      >
        <form onSubmit={saveExp} className="space-y-4">
          <div>
            <label htmlFor="exp-type" className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              id="exp-type"
              value={expForm.type}
              onChange={(e) =>
                setExpForm({
                  ...expForm,
                  type: e.target.value as "JOB" | "INTERN" | "PROJECT",
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="JOB">Work Experience</option>
              <option value="INTERN">Internship</option>
              <option value="PROJECT">Academic / Personal Project</option>
            </select>
          </div>
          <div>
            <label htmlFor="exp-title" className="block text-sm font-medium text-slate-700 mb-1">
              Role Title / Project Name
            </label>
            <input
              id="exp-title"
              required
              value={expForm.title}
              onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
              placeholder="e.g., Backend Developer Intern"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="exp-org" className="block text-sm font-medium text-slate-700 mb-1">
              Organization / Context
            </label>
            <input
              id="exp-org"
              required
              value={expForm.organization}
              onChange={(e) => setExpForm({ ...expForm, organization: e.target.value })}
              placeholder="e.g., Acme Corp or Academic Capstone"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-start" className="block text-sm font-medium text-slate-700 mb-1">
                Start Date
              </label>
              <input
                id="exp-start"
                required
                value={expForm.startDate}
                onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })}
                placeholder="May 2025"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exp-end" className="block text-sm font-medium text-slate-700 mb-1">
                End Date
              </label>
              <input
                id="exp-end"
                disabled={expForm.isCurrent}
                value={expForm.endDate}
                onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })}
                placeholder={expForm.isCurrent ? "Present" : "Aug 2025"}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={expForm.isCurrent}
              onChange={(e) =>
                setExpForm({ ...expForm, isCurrent: e.target.checked, endDate: "" })
              }
              className="rounded border-slate-300 text-indigo-600"
            />
            Currently active / ongoing
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-loc" className="block text-sm font-medium text-slate-700 mb-1">
                Location (Optional)
              </label>
              <input
                id="exp-loc"
                value={expForm.location}
                onChange={(e) => setExpForm({ ...expForm, location: e.target.value })}
                placeholder="Remote"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exp-url" className="block text-sm font-medium text-slate-700 mb-1">
                URL (Optional)
              </label>
              <input
                id="exp-url"
                type="url"
                value={expForm.url}
                onChange={(e) => setExpForm({ ...expForm, url: e.target.value })}
                placeholder="https://github.com/..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setExpModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingExp}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingExp ? "Saving..." : "Save Experience"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Guided STAR Bullet Modal */}
      <Modal
        open={bulletModalOpen}
        onClose={() => setBulletModalOpen(false)}
        title={editingBulletId ? "Edit STAR Work Bullet" : "Log STAR Work Bullet"}
        description="Saving automatically updates the semantic vector used to match future Job Descriptions."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={saveBullet} className="space-y-4">
          <div>
            <label htmlFor="b-action" className="block text-sm font-medium text-slate-700 mb-1">
              1. What you did (Action &amp; Context)
            </label>
            <textarea
              id="b-action"
              required
              rows={3}
              value={actionText}
              onChange={(e) => setActionText(e.target.value)}
              placeholder='e.g., "Built an inventory dashboard using React, TypeScript, and Node.js REST APIs"'
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label htmlFor="b-metric" className="block text-sm font-medium text-slate-700 mb-1">
              2. Measurable Result (Metric / Impact)
            </label>
            <input
              id="b-metric"
              value={metricText}
              onChange={(e) => setMetricText(e.target.value)}
              placeholder='e.g., "Reduced manual stock-checking time by 40%"'
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="b-tags" className="block text-sm font-medium text-slate-700 mb-1">
              3. Skill Tags (press Enter or comma)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {skillTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                >
                  {tag}
                  <button
                    type="button"
                    aria-label={`Remove ${tag}`}
                    onClick={() =>
                      setSkillTags((prev) => prev.filter((t) => t !== tag))
                    }
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <input
              id="b-tags"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag(tagDraft);
                }
              }}
              placeholder="React, PostgreSQL, REST API..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            {allExistingTags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {allExistingTags
                  .filter(
                    (t) =>
                      !skillTags.some((s) => s.toLowerCase() === t.toLowerCase())
                  )
                  .slice(0, 8)
                  .map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => addTag(suggestion)}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      + {suggestion}
                    </button>
                  ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBulletModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingBullet}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingBullet ? "Saving & Indexing..." : "Save Bullet"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind === "experience" ? "Experience" : "Work Bullet"}?`}
        message={
          deleteTarget?.kind === "experience"
            ? `Deleting "${deleteTarget.label}" will also permanently delete all work bullets attached to it (your previously saved Resume Builder drafts remain intact).`
            : `Are you sure you want to delete this work bullet from your vault?`
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function VaultPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-5xl mx-auto text-sm text-slate-500">
          Loading Career Vault...
        </div>
      }
    >
      <VaultContent />
    </Suspense>
  );
}
