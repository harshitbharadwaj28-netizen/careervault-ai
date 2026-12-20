"use client";

import React from "react";
import { ResumeDesignConfig } from "@/lib/resume/design-schema";

interface StylingTabProps {
  config: ResumeDesignConfig;
  onChange: (next: ResumeDesignConfig) => void;
}

const ACCENT_SWATCHES = [
  { color: "#111827", label: "Charcoal" },
  { color: "#1E3A5F", label: "Navy" },
  { color: "#334155", label: "Slate" },
  { color: "#0F766E", label: "Deep Teal" },
];

export function StylingTab({ config, onChange }: StylingTabProps) {
  return (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="s-font"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5"
        >
          ATS-Safe Font Family
        </label>
        <select
          id="s-font"
          value={config.fontFamily}
          onChange={(e) =>
            onChange({
              ...config,
              fontFamily: e.target.value as ResumeDesignConfig["fontFamily"],
            })
          }
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="Helvetica">Helvetica / Clean Sans (Recommended)</option>
          <option value="Times-Roman">Times New Roman / Classic Serif</option>
          <option value="Courier">Courier / Clean Monospace</option>
        </select>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="s-base-font" className="font-semibold text-slate-700">
              Base Body Font Size
            </label>
            <span className="font-bold text-indigo-700">{config.baseFontSizePt} pt</span>
          </div>
          <input
            id="s-base-font"
            type="range"
            min={8.5}
            max={12}
            step={0.5}
            value={config.baseFontSizePt}
            onChange={(e) =>
              onChange({ ...config, baseFontSizePt: Number(e.target.value) })
            }
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="s-name-font" className="font-semibold text-slate-700">
              Candidate Name Size
            </label>
            <span className="font-bold text-indigo-700">{config.nameFontSizePt} pt</span>
          </div>
          <input
            id="s-name-font"
            type="range"
            min={15}
            max={24}
            step={1}
            value={config.nameFontSizePt}
            onChange={(e) =>
              onChange({ ...config, nameFontSizePt: Number(e.target.value) })
            }
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="s-head-font" className="font-semibold text-slate-700">
              Section Heading Size
            </label>
            <span className="font-bold text-indigo-700">{config.headingFontSizePt} pt</span>
          </div>
          <input
            id="s-head-font"
            type="range"
            min={9.5}
            max={14}
            step={0.5}
            value={config.headingFontSizePt}
            onChange={(e) =>
              onChange({ ...config, headingFontSizePt: Number(e.target.value) })
            }
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="s-lh" className="font-semibold text-slate-700">
              Line Height
            </label>
            <span className="font-bold text-indigo-700">{config.lineHeight.toFixed(2)}</span>
          </div>
          <input
            id="s-lh"
            type="range"
            min={1.15}
            max={1.6}
            step={0.05}
            value={config.lineHeight}
            onChange={(e) =>
              onChange({ ...config, lineHeight: Number(e.target.value) })
            }
            className="w-full accent-indigo-600"
          />
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Subtle Accent Color
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {ACCENT_SWATCHES.map((s) => (
            <button
              key={s.color}
              type="button"
              onClick={() => onChange({ ...config, accentColor: s.color })}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                config.accentColor === s.color
                  ? "border-indigo-500 bg-indigo-50/60"
                  : "border-slate-200 bg-white"
              }`}
            >
              <span
                className="h-4 w-4 rounded-full border border-black/10 shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Bullet Style
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: "disc", label: "• Round Bullet" },
              { id: "dash", label: "– Clean Dash" },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onChange({ ...config, bulletStyle: b.id })}
              className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                config.bulletStyle === b.id
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 cursor-pointer">
        <span>Show Section Divider Rules</span>
        <input
          type="checkbox"
          checked={config.showSectionDividers}
          onChange={(e) =>
            onChange({ ...config, showSectionDividers: e.target.checked })
          }
          className="rounded border-slate-300 text-indigo-600"
        />
      </label>
    </div>
  );
}
