"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, RotateCcw, X, Plus } from "lucide-react";
import {
  ResumeDesignConfig,
  ResumeSectionKey,
  SECTION_LABELS,
} from "@/lib/resume/design-schema";
import { SelectedExperienceSnapshot } from "@/lib/validators/tailor";

interface SectionsTabProps {
  config: ResumeDesignConfig;
  summary: string;
  skills: string[];
  experiences: SelectedExperienceSnapshot[];
  onConfigChange: (next: ResumeDesignConfig) => void;
  onSummaryChange: (next: string) => void;
  onSkillsChange: (next: string[]) => void;
  onExperiencesChange: (next: SelectedExperienceSnapshot[]) => void;
}

export function SectionsTab({
  config,
  summary,
  skills,
  experiences,
  onConfigChange,
  onSummaryChange,
  onSkillsChange,
  onExperiencesChange,
}: SectionsTabProps) {
  const [skillDraft, setSkillDraft] = useState("");
  const [expandedExp, setExpandedExp] = useState<string | null>(
    experiences[0]?.experienceId ?? null
  );

  function moveSection(index: number, dir: -1 | 1) {
    const nextOrder = [...config.sectionOrder];
    const target = index + dir;
    if (target < 0 || target >= nextOrder.length) return;
    [nextOrder[index], nextOrder[target]] = [nextOrder[target], nextOrder[index]];
    onConfigChange({ ...config, sectionOrder: nextOrder });
  }

  function toggleSection(key: ResumeSectionKey) {
    onConfigChange({
      ...config,
      visibleSections: {
        ...config.visibleSections,
        [key]: !config.visibleSections[key],
      },
    });
  }

  function addSkill() {
    const cleaned = skillDraft.trim();
    if (!cleaned) return;
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      onSkillsChange([...skills, cleaned]);
    }
    setSkillDraft("");
  }

  function updateBullet(
    expId: string,
    bulletId: string,
    patch: { enabled?: boolean; tailoredText?: string }
  ) {
    onExperiencesChange(
      experiences.map((exp) =>
        exp.experienceId !== expId
          ? exp
          : {
              ...exp,
              bullets: exp.bullets.map((b) =>
                b.bulletId !== bulletId ? b : { ...b, ...patch }
              ),
            }
      )
    );
  }

  return (
    <div className="space-y-5">
      {/* Section Visibility & Ordering */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Section Order &amp; Visibility
        </h3>
        <div className="space-y-1.5">
          {config.sectionOrder.map((key, idx) => (
            <div
              key={key}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2"
            >
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.visibleSections[key]}
                  onChange={() => toggleSection(key)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>{SECTION_LABELS[key]}</span>
              </label>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move ${SECTION_LABELS[key]} up`}
                  className="p-1 rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === config.sectionOrder.length - 1}
                  aria-label={`Move ${SECTION_LABELS[key]} down`}
                  className="p-1 rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Summary Inline Editor */}
      <div>
        <label
          htmlFor="b-summary-edit"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5"
        >
          Professional Summary
        </label>
        <textarea
          id="b-summary-edit"
          rows={3}
          value={summary}
          onChange={(e) => onSummaryChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {/* Skills Manager */}
      <div>
        <label
          htmlFor="b-skill-add"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5"
        >
          Skills (Ordered)
        </label>
        <div className="flex gap-1.5 mb-2">
          <input
            id="b-skill-add"
            value={skillDraft}
            onChange={(e) => setSkillDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill();
              }
            }}
            placeholder="Add skill..."
            className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={addSkill}
            aria-label="Add skill"
            className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {skill}
              <button
                type="button"
                aria-label={`Remove ${skill}`}
                onClick={() => onSkillsChange(skills.filter((s) => s !== skill))}
              >
                <X className="w-3 h-3 text-slate-400 hover:text-red-600" />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Inline Experience & Bullet Content */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Edit Bullets (Vault Stays Untouched)
        </h3>
        <div className="space-y-2">
          {experiences.map((exp) => {
            const isOpen = expandedExp === exp.experienceId;
            return (
              <div
                key={exp.experienceId}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="px-3 py-2 bg-slate-50 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exp.enabled}
                      onChange={(e) =>
                        onExperiencesChange(
                          experiences.map((x) =>
                            x.experienceId === exp.experienceId
                              ? { ...x, enabled: e.target.checked }
                              : x
                          )
                        )
                      }
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span className="truncate">{exp.title}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedExp(isOpen ? null : exp.experienceId)
                    }
                    className="text-[11px] font-semibold text-indigo-600 shrink-0"
                  >
                    {isOpen ? "Hide" : "Edit"}
                  </button>
                </div>
                {isOpen && (
                  <div className="p-2.5 space-y-2.5">
                    {exp.bullets.map((b) => (
                      <div key={b.bulletId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={b.enabled}
                              onChange={(e) =>
                                updateBullet(exp.experienceId, b.bulletId, {
                                  enabled: e.target.checked,
                                })
                              }
                              className="rounded border-slate-300 text-indigo-600"
                            />
                            Include bullet
                          </label>
                          {b.tailoredText !== b.originalText && (
                            <button
                              type="button"
                              onClick={() =>
                                updateBullet(exp.experienceId, b.bulletId, {
                                  tailoredText: b.originalText,
                                })
                              }
                              className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 hover:text-indigo-600"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Revert
                            </button>
                          )}
                        </div>
                        <textarea
                          rows={2}
                          value={b.tailoredText}
                          onChange={(e) =>
                            updateBullet(exp.experienceId, b.bulletId, {
                              tailoredText: e.target.value,
                            })
                          }
                          className="w-full rounded border border-slate-200 px-2 py-1.5 text-[11px] leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
