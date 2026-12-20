"use client";

import React, { useEffect, useState } from "react";
import {
  UserCircle,
  GraduationCap,
  Award,
  Plus,
  Pencil,
  Trash2,
  Save,
  ExternalLink,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/ToastProvider";

interface ProfileData {
  name: string;
  email: string;
  headline: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
}

interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string | null;
  startYear: number;
  endYear: number | null;
  grade: string | null;
}

interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  issueDate: string | null;
  expiryDate: string | null;
  credentialUrl: string | null;
}

export default function ProfilePage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [profile, setProfile] = useState<ProfileData>({
    name: "",
    email: "",
    headline: "",
    phone: "",
    location: "",
    linkedinUrl: "",
    githubUrl: "",
    portfolioUrl: "",
  });

  const [educations, setEducations] = useState<EducationItem[]>([]);
  const [certifications, setCertifications] = useState<CertificationItem[]>([]);

  // Education modal state
  const [eduModalOpen, setEduModalOpen] = useState(false);
  const [editingEduId, setEditingEduId] = useState<string | null>(null);
  const [eduForm, setEduForm] = useState({
    institution: "",
    degree: "",
    fieldOfStudy: "",
    startYear: "2023",
    endYear: "2026",
    grade: "",
  });
  const [savingEdu, setSavingEdu] = useState(false);

  // Certification modal state
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [certForm, setCertForm] = useState({
    title: "",
    issuer: "",
    issueDate: "",
    expiryDate: "",
    credentialUrl: "",
  });
  const [savingCert, setSavingCert] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "education" | "certification";
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [pRes, eRes, cRes] = await Promise.all([
        fetch("/api/profile"),
        fetch("/api/education"),
        fetch("/api/certifications"),
      ]);
      const [pData, eData, cData] = await Promise.all([
        pRes.json(),
        eRes.json(),
        cRes.json(),
      ]);
      if (pRes.ok && pData.profile) {
        setProfile({
          name: pData.profile.name || "",
          email: pData.profile.email || "",
          headline: pData.profile.headline || "",
          phone: pData.profile.phone || "",
          location: pData.profile.location || "",
          linkedinUrl: pData.profile.linkedinUrl || "",
          githubUrl: pData.profile.githubUrl || "",
          portfolioUrl: pData.profile.portfolioUrl || "",
        });
      }
      if (eRes.ok) setEducations(eData.educations || []);
      if (cRes.ok) setCertifications(cData.certifications || []);
    } catch {
      showToast("Failed to load profile details.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      showToast("Master profile header saved.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save profile", "error");
    } finally {
      setSavingProfile(false);
    }
  }

  function openNewEdu() {
    setEditingEduId(null);
    setEduForm({
      institution: "",
      degree: "",
      fieldOfStudy: "",
      startYear: "2023",
      endYear: "2026",
      grade: "",
    });
    setEduModalOpen(true);
  }

  function openEditEdu(item: EducationItem) {
    setEditingEduId(item.id);
    setEduForm({
      institution: item.institution,
      degree: item.degree,
      fieldOfStudy: item.fieldOfStudy || "",
      startYear: String(item.startYear),
      endYear: item.endYear ? String(item.endYear) : "",
      grade: item.grade || "",
    });
    setEduModalOpen(true);
  }

  async function saveEdu(e: React.FormEvent) {
    e.preventDefault();
    setSavingEdu(true);
    try {
      const url = editingEduId
        ? `/api/education/${editingEduId}`
        : "/api/education";
      const method = editingEduId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...eduForm,
          startYear: Number(eduForm.startYear),
          endYear: eduForm.endYear ? Number(eduForm.endYear) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setEduModalOpen(false);
      showToast(editingEduId ? "Education updated." : "Education added.");
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSavingEdu(false);
    }
  }

  function openNewCert() {
    setEditingCertId(null);
    setCertForm({
      title: "",
      issuer: "",
      issueDate: "",
      expiryDate: "",
      credentialUrl: "",
    });
    setCertModalOpen(true);
  }

  function openEditCert(item: CertificationItem) {
    setEditingCertId(item.id);
    setCertForm({
      title: item.title,
      issuer: item.issuer,
      issueDate: item.issueDate || "",
      expiryDate: item.expiryDate || "",
      credentialUrl: item.credentialUrl || "",
    });
    setCertModalOpen(true);
  }

  async function saveCert(e: React.FormEvent) {
    e.preventDefault();
    setSavingCert(true);
    try {
      const url = editingCertId
        ? `/api/certifications/${editingCertId}`
        : "/api/certifications";
      const method = editingCertId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(certForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setCertModalOpen(false);
      showToast(editingCertId ? "Certification updated." : "Certification added.");
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSavingCert(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpoint =
        deleteTarget.kind === "education"
          ? `/api/education/${deleteTarget.id}`
          : `/api/certifications/${deleteTarget.id}`;
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast(`Deleted "${deleteTarget.label}".`);
      setDeleteTarget(null);
      await loadAll();
    } catch {
      showToast("Failed to delete item.", "error");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4 animate-pulse">
        <div className="h-8 w-56 bg-slate-200 rounded" />
        <div className="h-64 bg-slate-200 rounded-2xl" />
        <div className="h-40 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Master Profile</h1>
        <p className="text-sm text-slate-600 mt-1">
          Save your consistent resume header, degrees, and certifications once — every tailored PDF pulls from here automatically.
        </p>
      </div>

      {/* Contact Header Card */}
      <form
        onSubmit={saveProfile}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <UserCircle className="w-5 h-5 text-indigo-600" />
            Resume Contact Header
          </h2>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? "Saving..." : "Save Header"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="p-name" className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="p-name"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label htmlFor="p-email" className="block text-sm font-medium text-slate-700 mb-1">
              Account Email
            </label>
            <input
              id="p-email"
              readOnly
              value={profile.email}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="p-headline" className="block text-sm font-medium text-slate-700 mb-1">
              Professional Headline
            </label>
            <input
              id="p-headline"
              value={profile.headline}
              onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
              placeholder="e.g., Full-Stack Developer | Next.js, Node.js & PostgreSQL"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label htmlFor="p-phone" className="block text-sm font-medium text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="p-phone"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-location" className="block text-sm font-medium text-slate-700 mb-1">
              City / Country
            </label>
            <input
              id="p-location"
              value={profile.location}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              placeholder="Bengaluru, India"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-linkedin" className="block text-sm font-medium text-slate-700 mb-1">
              LinkedIn URL
            </label>
            <input
              id="p-linkedin"
              type="url"
              value={profile.linkedinUrl}
              onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
              placeholder="https://linkedin.com/in/..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-github" className="block text-sm font-medium text-slate-700 mb-1">
              GitHub URL
            </label>
            <input
              id="p-github"
              type="url"
              value={profile.githubUrl}
              onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
              placeholder="https://github.com/..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="p-portfolio" className="block text-sm font-medium text-slate-700 mb-1">
              Portfolio Website URL
            </label>
            <input
              id="p-portfolio"
              type="url"
              value={profile.portfolioUrl}
              onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })}
              placeholder="https://yourportfolio.dev"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </form>

      {/* Education Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-600" />
            Education
          </h2>
          <button
            type="button"
            onClick={openNewEdu}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Education
          </button>
        </div>

        {educations.length === 0 ? (
          <p className="text-sm text-slate-500">No education entries added yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {educations.map((edu) => (
              <div key={edu.id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {edu.degree}
                    {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {edu.institution} • {edu.startYear}–{edu.endYear ?? "Present"}
                    {edu.grade ? ` • ${edu.grade}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditEdu(edu)}
                    aria-label="Edit education"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "education",
                        id: edu.id,
                        label: edu.degree,
                      })
                    }
                    aria-label="Delete education"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Certifications Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            Certifications
          </h2>
          <button
            type="button"
            onClick={openNewCert}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Certification
          </button>
        </div>

        {certifications.length === 0 ? (
          <p className="text-sm text-slate-500">No certifications added yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {certifications.map((cert) => (
              <div key={cert.id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    {cert.title}
                    {cert.credentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:text-indigo-700"
                        aria-label="Open credential URL"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {cert.issuer}
                    {cert.issueDate ? ` • Issued ${cert.issueDate}` : ""}
                    {cert.expiryDate ? ` • Expires ${cert.expiryDate}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditCert(cert)}
                    aria-label="Edit certification"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "certification",
                        id: cert.id,
                        label: cert.title,
                      })
                    }
                    aria-label="Delete certification"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Education Modal */}
      <Modal
        open={eduModalOpen}
        onClose={() => setEduModalOpen(false)}
        title={editingEduId ? "Edit Education" : "Add Education"}
      >
        <form onSubmit={saveEdu} className="space-y-4">
          <div>
            <label htmlFor="edu-inst" className="block text-sm font-medium text-slate-700 mb-1">
              Institution
            </label>
            <input
              id="edu-inst"
              required
              value={eduForm.institution}
              onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
              placeholder="Amity University Online"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="edu-degree" className="block text-sm font-medium text-slate-700 mb-1">
              Degree
            </label>
            <input
              id="edu-degree"
              required
              value={eduForm.degree}
              onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
              placeholder="Bachelor of Computer Applications (BCA)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="edu-field" className="block text-sm font-medium text-slate-700 mb-1">
              Field of Study
            </label>
            <input
              id="edu-field"
              value={eduForm.fieldOfStudy}
              onChange={(e) => setEduForm({ ...eduForm, fieldOfStudy: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edu-start" className="block text-sm font-medium text-slate-700 mb-1">
                Start Year
              </label>
              <input
                id="edu-start"
                type="number"
                required
                value={eduForm.startYear}
                onChange={(e) => setEduForm({ ...eduForm, startYear: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edu-end" className="block text-sm font-medium text-slate-700 mb-1">
                End Year
              </label>
              <input
                id="edu-end"
                type="number"
                value={eduForm.endYear}
                onChange={(e) => setEduForm({ ...eduForm, endYear: e.target.value })}
                placeholder="Present if blank"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="edu-grade" className="block text-sm font-medium text-slate-700 mb-1">
              CGPA / Percentage
            </label>
            <input
              id="edu-grade"
              value={eduForm.grade}
              onChange={(e) => setEduForm({ ...eduForm, grade: e.target.value })}
              placeholder="e.g., 8.9 CGPA"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEduModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdu}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingEdu ? "Saving..." : "Save Education"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Certification Modal */}
      <Modal
        open={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        title={editingCertId ? "Edit Certification" : "Add Certification"}
      >
        <form onSubmit={saveCert} className="space-y-4">
          <div>
            <label htmlFor="cert-title" className="block text-sm font-medium text-slate-700 mb-1">
              Certification Title
            </label>
            <input
              id="cert-title"
              required
              value={certForm.title}
              onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cert-issuer" className="block text-sm font-medium text-slate-700 mb-1">
              Issuing Organization
            </label>
            <input
              id="cert-issuer"
              required
              value={certForm.issuer}
              onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cert-issue" className="block text-sm font-medium text-slate-700 mb-1">
                Issue Date
              </label>
              <input
                id="cert-issue"
                value={certForm.issueDate}
                onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })}
                placeholder="Aug 2025"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cert-exp" className="block text-sm font-medium text-slate-700 mb-1">
                Expiry Date (Optional)
              </label>
              <input
                id="cert-exp"
                value={certForm.expiryDate}
                onChange={(e) => setCertForm({ ...certForm, expiryDate: e.target.value })}
                placeholder="Aug 2028"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="cert-url" className="block text-sm font-medium text-slate-700 mb-1">
              Credential URL (Optional)
            </label>
            <input
              id="cert-url"
              type="url"
              value={certForm.credentialUrl}
              onChange={(e) =>
                setCertForm({ ...certForm, credentialUrl: e.target.value })
              }
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCertModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingCert}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingCert ? "Saving..." : "Save Certification"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind === "education" ? "Education" : "Certification"}?`}
        message={`Are you sure you want to remove "${deleteTarget?.label}" from your Master Profile?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
