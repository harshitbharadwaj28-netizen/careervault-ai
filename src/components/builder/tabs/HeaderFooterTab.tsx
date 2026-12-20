"use client";

import React from "react";
import { ResumeDesignConfig } from "@/lib/resume/design-schema";

interface HeaderFooterTabProps {
  config: ResumeDesignConfig;
  onChange: (next: ResumeDesignConfig) => void;
}

export function HeaderFooterTab({ config, onChange }: HeaderFooterTabProps) {
  const toggles: Array<{ key: keyof ResumeDesignConfig; label: string }> = [
    { key: "showHeadline", label: "Professional Headline" },
    { key: "showEmail", label: "Email Address" },
    { key: "showPhone", label: "Phone Number" },
    { key: "showLocation", label: "City / Location" },
    { key: "showLinkedIn", label: "LinkedIn Profile URL" },
    { key: "showGitHub", label: "GitHub Profile URL" },
    { key: "showPortfolio", label: "Portfolio Website URL" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Header Alignment
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {(["left", "center"] as const).map((align) => (
            <button
              key={align}
              type="button"
              onClick={() => onChange({ ...config, headerAlignment: align })}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize ${
                config.headerAlignment === align
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {align}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Contact Separator
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {(["|", "•", "—"] as const).map((sep) => (
            <button
              key={sep}
              type="button"
              onClick={() => onChange({ ...config, contactSeparator: sep })}
              className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                config.contactSeparator === sep
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {sep}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Visible Header Fields
        </h3>
        <div className="space-y-1.5">
          {toggles.map((t) => (
            <label
              key={t.key}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <span>{t.label}</span>
              <input
                type="checkbox"
                checked={Boolean(config[t.key])}
                onChange={(e) =>
                  onChange({ ...config, [t.key]: e.target.checked })
                }
                className="rounded border-slate-300 text-indigo-600"
              />
            </label>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="hf-footer"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5"
        >
          Subtle Footer
        </label>
        <select
          id="hf-footer"
          value={config.footerTextMode}
          onChange={(e) => {
            const mode = e.target.value as ResumeDesignConfig["footerTextMode"];
            onChange({
              ...config,
              footerTextMode: mode,
              showFooter: mode !== "none",
            });
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="none">None (Cleanest ATS)</option>
          <option value="page_numbers">Page Numbers (Page 1 of 1)</option>
          <option value="updated_date">Updated Month &amp; Year</option>
        </select>
      </div>
    </div>
  );
}
