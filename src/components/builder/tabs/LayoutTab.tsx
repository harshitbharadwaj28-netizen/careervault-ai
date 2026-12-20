"use client";

import React from "react";
import {
  DENSITY_PRESETS,
  DensityPreset,
  ResumeDesignConfig,
} from "@/lib/resume/design-schema";

interface LayoutTabProps {
  config: ResumeDesignConfig;
  onChange: (next: ResumeDesignConfig) => void;
}

const PRESET_CARDS: Array<{
  id: DensityPreset;
  title: string;
  desc: string;
}> = [
  {
    id: "ultra_dense",
    title: "Ultra-Dense (1-Page Fit)",
    desc: "Tightest margins (9mm) & spacing for fitting rich history onto a single sheet.",
  },
  {
    id: "compact_ats",
    title: "Compact ATS (Recommended)",
    desc: "Balanced ATS-grade spacing (12mm margins, 10pt font) with zero wasted space.",
  },
  {
    id: "standard_executive",
    title: "Standard Executive",
    desc: "Generous breathing room (16mm margins, 10.5pt font) for crisp multi-page readability.",
  },
];

export function LayoutTab({ config, onChange }: LayoutTabProps) {
  function applyPreset(preset: DensityPreset) {
    onChange({
      ...config,
      densityPreset: preset,
      ...DENSITY_PRESETS[preset],
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Page Size
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              { id: "A4", label: "A4 Portrait", sub: "210 × 297 mm" },
              { id: "LETTER", label: "US Letter", sub: '8.5" × 11"' },
            ] as const
          ).map((size) => (
            <button
              key={size.id}
              type="button"
              onClick={() => onChange({ ...config, pageSize: size.id })}
              className={`rounded-xl border p-3 text-left transition ${
                config.pageSize === size.id
                  ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="text-xs font-semibold text-slate-900">{size.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{size.sub}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          PDF Spacing &amp; Density Preset
        </h3>
        <div className="space-y-2">
          {PRESET_CARDS.map((card) => {
            const active = config.densityPreset === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => applyPreset(card.id)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {card.title}
                  </span>
                  {active && (
                    <span className="text-[10px] font-bold text-indigo-700">
                      ✓ Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {card.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 pt-1">
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="slider-margin" className="font-semibold text-slate-700">
              Page Margins
            </label>
            <span className="font-bold text-indigo-700">{config.pageMarginMm} mm</span>
          </div>
          <input
            id="slider-margin"
            type="range"
            min={8}
            max={22}
            step={1}
            value={config.pageMarginMm}
            onChange={(e) =>
              onChange({ ...config, pageMarginMm: Number(e.target.value) })
            }
            className="w-full accent-indigo-600"
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>8mm (Tight)</span>
            <span>22mm (Wide)</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="slider-sec-gap" className="font-semibold text-slate-700">
              Section Vertical Gap
            </label>
            <span className="font-bold text-indigo-700">{config.sectionGapPx} px</span>
          </div>
          <input
            id="slider-sec-gap"
            type="range"
            min={6}
            max={24}
            step={1}
            value={config.sectionGapPx}
            onChange={(e) =>
              onChange({ ...config, sectionGapPx: Number(e.target.value) })
            }
            className="w-full accent-indigo-600"
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>6px (Tight)</span>
            <span>24px (Spacious)</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="slider-item-gap" className="font-semibold text-slate-700">
              Item Gap
            </label>
            <span className="font-bold text-indigo-700">{config.itemGapPx} px</span>
          </div>
          <input
            id="slider-item-gap"
            type="range"
            min={2}
            max={12}
            step={1}
            value={config.itemGapPx}
            onChange={(e) =>
              onChange({ ...config, itemGapPx: Number(e.target.value) })
            }
            className="w-full accent-indigo-600"
          />
        </div>
      </div>
    </div>
  );
}
