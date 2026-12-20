"use client";

import React, { useEffect, useState } from "react";
import {
  Cpu,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Shield,
  Zap,
  Save,
} from "lucide-react";

interface SanitizedConfig {
  llmProvider: "openrouter" | "openai_compatible";
  llmBaseUrl: string;
  llmModel: string;
  hasLlmApiKey: boolean;
  llmApiKeyMasked: string;
  llmKeySource: "db" | "env" | "none";
  embeddingMode: "local" | "cloud" | "disabled";
  localEmbeddingModel: string;
  cloudEmbeddingProvider: "huggingface" | "openai_compatible" | "gemini";
  cloudEmbeddingBaseUrl: string;
  cloudEmbeddingModel: string;
  hasCloudEmbeddingApiKey: boolean;
  cloudEmbeddingApiKeyMasked: string;
  cloudKeySource: "db" | "env" | "none";
  enableKeywordFallback: boolean;
}

interface HealthSummary {
  activeModelId: string;
  totalBullets: number;
  indexedWithActiveModel: number;
  staleOrMissingCount: number;
}

export default function AdminSettingsPage() {
  const [config, setConfig] = useState<SanitizedConfig | null>(null);
  const [health, setHealth] = useState<HealthSummary | null>(null);
  const [llmApiKeyInput, setLlmApiKeyInput] = useState("");
  const [cloudApiKeyInput, setCloudApiKeyInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingLlm, setTestingLlm] = useState(false);
  const [testingEmbed, setTestingEmbed] = useState(false);
  const [reindexing, setReindexing] = useState(false);

  const [notice, setNotice] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  async function fetchSettings() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load settings.");
      setConfig(data.config);
      setHealth(data.health);
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load settings.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSettings();
  }, []);

  async function handleSave(extra?: {
    clearLlmApiKey?: boolean;
    clearCloudEmbeddingApiKey?: boolean;
  }) {
    if (!config) return;
    setSaving(true);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          llmProvider: config.llmProvider,
          llmBaseUrl: config.llmBaseUrl,
          llmModel: config.llmModel,
          llmApiKey: llmApiKeyInput.trim() || undefined,
          clearLlmApiKey: extra?.clearLlmApiKey,
          embeddingMode: config.embeddingMode,
          localEmbeddingModel: config.localEmbeddingModel,
          cloudEmbeddingProvider: config.cloudEmbeddingProvider,
          cloudEmbeddingBaseUrl: config.cloudEmbeddingBaseUrl,
          cloudEmbeddingModel: config.cloudEmbeddingModel,
          cloudEmbeddingApiKey: cloudApiKeyInput.trim() || undefined,
          clearCloudEmbeddingApiKey: extra?.clearCloudEmbeddingApiKey,
          enableKeywordFallback: config.enableKeywordFallback,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed.");
      setConfig(data.config);
      setHealth(data.health);
      setLlmApiKeyInput("");
      setCloudApiKeyInput("");
      setNotice({ type: "success", text: "AI & Embedding settings saved securely." });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTestLlm() {
    setTestingLlm(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/test-llm", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setNotice({
          type: "success",
          text: `LLM connected! Model: ${data.model} (${data.latencyMs}ms).`,
        });
      } else {
        setNotice({ type: "error", text: data.error || "LLM connection failed." });
      }
    } catch {
      setNotice({ type: "error", text: "Network error testing LLM." });
    } finally {
      setTestingLlm(false);
    }
  }

  async function handleTestEmbedding() {
    setTestingEmbed(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/test-embedding", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setNotice({
          type: "success",
          text:
            data.mode === "disabled"
              ? data.message
              : `Embedding engine ready! ${data.modelId} — ${data.dimensions} dims (${data.latencyMs}ms).`,
        });
      } else {
        setNotice({
          type: "error",
          text: data.error || "Embedding test failed.",
        });
      }
    } catch {
      setNotice({ type: "error", text: "Network error testing embeddings." });
    } finally {
      setTestingEmbed(false);
    }
  }

  async function handleReindex() {
    setReindexing(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/reindex-bullets", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Re-index failed.");
      setHealth(data.health);
      setNotice({
        type: data.failed > 0 ? "info" : "success",
        text: `Re-index complete: ${data.updated} updated, ${data.failed} failed (Active model: ${data.activeModelId}).`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to re-index bullets.",
      });
    } finally {
      setReindexing(false);
    }
  }

  if (loading || !config) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/3" />
          <div className="h-48 bg-slate-200 rounded-2xl" />
          <div className="h-48 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-indigo-600" />
            Admin AI &amp; Embedding Settings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            API keys are encrypted with AES-256-GCM before storage and never exposed to browsers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleSave()}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>

      {notice && (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2 ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Vector Index Health */}
      {health && (
        <div
          className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
            health.staleOrMissingCount > 0 && config.embeddingMode !== "disabled"
              ? "border-amber-300 bg-amber-50"
              : "border-slate-200 bg-white"
          }`}
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Semantic Vector Index Health
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Active model:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                {health.activeModelId}
              </code>{" "}
              — <strong>{health.indexedWithActiveModel}</strong> /{" "}
              <strong>{health.totalBullets}</strong> bullets indexed.
            </p>
            {health.staleOrMissingCount > 0 && config.embeddingMode !== "disabled" && (
              <p className="text-xs text-amber-800 mt-1">
                {health.staleOrMissingCount} bullet(s) need indexing to match the active embedding model.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleReindex}
            disabled={reindexing || config.embeddingMode === "disabled"}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${reindexing ? "animate-spin" : ""}`} />
            {reindexing ? "Re-indexing..." : "Re-index All Bullets"}
          </button>
        </div>
      )}

      {/* LLM Settings Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-indigo-600" />
            LLM Provider (JD Parsing &amp; Bullet Polishing)
          </h2>
          <button
            type="button"
            onClick={handleTestLlm}
            disabled={testingLlm}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
          >
            <Zap className="w-3.5 h-3.5" />
            {testingLlm ? "Testing..." : "Test LLM Connection"}
          </button>
        </div>

        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600">
          OpenRouter free-tier tip: unfunded accounts allow <strong>20 req/min</strong> and{" "}
          <strong>50 req/day</strong> on <code>:free</code> / <code>openrouter/free</code> models.
          CareerVault batches all bullet rewrites into <strong>1 call per JD</strong> to conserve quota.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="llmProvider" className="block text-sm font-medium text-slate-700 mb-1">
              Provider
            </label>
            <select
              id="llmProvider"
              value={config.llmProvider}
              onChange={(e) =>
                setConfig({
                  ...config,
                  llmProvider: e.target.value as SanitizedConfig["llmProvider"],
                  llmBaseUrl:
                    e.target.value === "openrouter"
                      ? "https://openrouter.ai/api/v1"
                      : config.llmBaseUrl,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="openrouter">OpenRouter (Recommended Free)</option>
              <option value="openai_compatible">Custom OpenAI-Compatible</option>
            </select>
          </div>

          <div>
            <label htmlFor="llmModel" className="block text-sm font-medium text-slate-700 mb-1">
              Model ID
            </label>
            <input
              id="llmModel"
              type="text"
              value={config.llmModel}
              onChange={(e) => setConfig({ ...config, llmModel: e.target.value })}
              placeholder="openrouter/free"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="llmBaseUrl" className="block text-sm font-medium text-slate-700 mb-1">
              Base URL
            </label>
            <input
              id="llmBaseUrl"
              type="url"
              value={config.llmBaseUrl}
              onChange={(e) => setConfig({ ...config, llmBaseUrl: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="llmApiKey" className="block text-sm font-medium text-slate-700 mb-1">
              API Key{" "}
              {config.hasLlmApiKey && (
                <span className="ml-2 inline-block rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  Saved ({config.llmKeySource.toUpperCase()}): {config.llmApiKeyMasked}
                </span>
              )}
            </label>
            <div className="flex gap-2">
              <input
                id="llmApiKey"
                type="password"
                value={llmApiKeyInput}
                onChange={(e) => setLlmApiKeyInput(e.target.value)}
                placeholder="Leave blank to keep existing key, or paste sk-or-v1-..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {config.llmKeySource === "db" && (
                <button
                  type="button"
                  onClick={() => handleSave({ clearLlmApiKey: true })}
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dual Embedding Engine Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-600" />
            Dual Embedding Engine (Semantic Cosine Matching)
          </h2>
          <button
            type="button"
            onClick={handleTestEmbedding}
            disabled={testingEmbed}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
          >
            <Zap className="w-3.5 h-3.5" />
            {testingEmbed ? "Testing..." : "Test Embedding Engine"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                id: "local",
                title: "Local (Transformers.js)",
                sub: "Free, offline, zero rate limits (384-dim)",
              },
              {
                id: "cloud",
                title: "Cloud API (Free Tier)",
                sub: "Lightweight for Vercel deployments",
              },
              {
                id: "disabled",
                title: "Disabled (Keyword Only)",
                sub: "100% deterministic skill-tag scoring",
              },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setConfig({ ...config, embeddingMode: opt.id })}
              className={`text-left rounded-xl border p-3.5 transition ${
                config.embeddingMode === opt.id
                  ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="text-sm font-semibold text-slate-900">{opt.title}</div>
              <div className="text-xs text-slate-600 mt-0.5">{opt.sub}</div>
            </button>
          ))}
        </div>

        {config.embeddingMode === "local" && (
          <div>
            <label
              htmlFor="localEmbeddingModel"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Local Model Name
            </label>
            <input
              id="localEmbeddingModel"
              type="text"
              value={config.localEmbeddingModel}
              onChange={(e) =>
                setConfig({ ...config, localEmbeddingModel: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <p className="text-xs text-slate-500 mt-1">
              First run downloads the ~23 MB quantized model once and caches it locally.
            </p>
          </div>
        )}

        {config.embeddingMode === "cloud" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="cloudProvider"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Cloud Provider
              </label>
              <select
                id="cloudProvider"
                value={config.cloudEmbeddingProvider}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    cloudEmbeddingProvider: e.target
                      .value as SanitizedConfig["cloudEmbeddingProvider"],
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="huggingface">Hugging Face Inference (Free Token)</option>
                <option value="gemini">Google Gemini (Free Embedding Tier)</option>
                <option value="openai_compatible">Custom OpenAI-Compatible</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="cloudModel"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Cloud Embedding Model
              </label>
              <input
                id="cloudModel"
                type="text"
                value={config.cloudEmbeddingModel}
                onChange={(e) =>
                  setConfig({ ...config, cloudEmbeddingModel: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {config.cloudEmbeddingProvider !== "gemini" && (
              <div className="md:col-span-2">
                <label
                  htmlFor="cloudBaseUrl"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Cloud Base URL
                </label>
                <input
                  id="cloudBaseUrl"
                  type="url"
                  value={config.cloudEmbeddingBaseUrl}
                  onChange={(e) =>
                    setConfig({ ...config, cloudEmbeddingBaseUrl: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div className="md:col-span-2">
              <label
                htmlFor="cloudApiKey"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Cloud Embedding API Key{" "}
                {config.hasCloudEmbeddingApiKey && (
                  <span className="ml-2 inline-block rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    Saved ({config.cloudKeySource.toUpperCase()}):{" "}
                    {config.cloudEmbeddingApiKeyMasked}
                  </span>
                )}
              </label>
              <div className="flex gap-2">
                <input
                  id="cloudApiKey"
                  type="password"
                  value={cloudApiKeyInput}
                  onChange={(e) => setCloudApiKeyInput(e.target.value)}
                  placeholder="Leave blank to keep existing key"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {config.cloudKeySource === "db" && (
                  <button
                    type="button"
                    onClick={() => handleSave({ clearCloudEmbeddingApiKey: true })}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Fallback toggle */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 flex items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Auto-Fallback to Keyword &amp; Skill-Tag Matching
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Automatically keep JD analysis working if OpenRouter hits a 429 rate limit or is unavailable.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={config.enableKeywordFallback}
          onClick={() =>
            setConfig({
              ...config,
              enableKeywordFallback: !config.enableKeywordFallback,
            })
          }
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            config.enableKeywordFallback ? "bg-indigo-600" : "bg-slate-300"
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              config.enableKeywordFallback ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </section>
    </div>
  );
}
