import { z } from "zod";
import { getRuntimeAIConfig, RuntimeAIConfig } from "@/lib/settings";
import { AIProviderError } from "@/lib/ai/errors";
import { extractJsonFromLlmText } from "@/lib/ai/json-parser";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function callLLMText(
  messages: ChatMessage[],
  options?: {
    configOverride?: Partial<RuntimeAIConfig>;
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
  }
): Promise<{ text: string; model: string; latencyMs: number }> {
  const baseConfig = await getRuntimeAIConfig();
  const config: RuntimeAIConfig = {
    ...baseConfig,
    ...(options?.configOverride || {}),
  };

  if (!config.llmApiKey || config.llmApiKey.trim().length === 0) {
    throw new AIProviderError(
      "MISSING_KEY",
      "LLM API key is not configured. Add an OpenRouter key in Admin Settings."
    );
  }

  const baseUrl = config.llmBaseUrl.replace(/\/+$/, "");
  const endpoint = `${baseUrl}/chat/completions`;
  const timeoutMs = options?.timeoutMs ?? 120_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.llmApiKey}`,
    };

    if (config.llmProvider === "openrouter") {
      headers["HTTP-Referer"] = "https://careervault.local";
      headers["X-Title"] = "CareerVault AI";
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: config.llmModel,
        messages,
        temperature: options?.temperature ?? 0.2,
        max_tokens: options?.maxTokens ?? 4096,
      }),
    });

    if (res.status === 401 || res.status === 403) {
      throw new AIProviderError(
        "UNAUTHORIZED",
        "LLM API key was rejected by the provider.",
        res.status
      );
    }

    if (res.status === 429) {
      throw new AIProviderError(
        "RATE_LIMITED",
        "Free-tier rate limit reached (HTTP 429). Try again later or use Keyword Fallback mode.",
        429
      );
    }

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new AIProviderError(
        "PROVIDER_DOWN",
        `LLM provider error (HTTP ${res.status}): ${errBody.slice(0, 200)}`,
        res.status
      );
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null;
          reasoning?: string | null;
          reasoning_content?: string | null;
        };
      }>;
      model?: string;
    };

    const msg = data.choices?.[0]?.message;
    const rawContent =
      (typeof msg?.content === "string" && msg.content.trim().length > 0
        ? msg.content
        : null) ??
      (typeof msg?.reasoning_content === "string" &&
      msg.reasoning_content.trim().length > 0
        ? msg.reasoning_content
        : null) ??
      (typeof msg?.reasoning === "string" && msg.reasoning.trim().length > 0
        ? msg.reasoning
        : null);

    if (!rawContent) {
      throw new AIProviderError(
        "INVALID_JSON",
        "LLM returned an empty response payload."
      );
    }

    return {
      text: rawContent,
      model: data.model || config.llmModel,
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    if (error instanceof AIProviderError) {
      throw error;
    }
    if ((error as { name?: string })?.name === "AbortError") {
      throw new AIProviderError(
        "TIMEOUT",
        "LLM request timed out. Switching to fallback if enabled."
      );
    }
    throw new AIProviderError(
      "PROVIDER_DOWN",
      error instanceof Error ? error.message : "Unable to reach LLM provider."
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function callLLMJson<T>(
  messages: ChatMessage[],
  schema: z.ZodType<T>,
  options?: {
    configOverride?: Partial<RuntimeAIConfig>;
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
  }
): Promise<{ data: T; model: string; latencyMs: number }> {
  // Max 1 retry strictly on malformed JSON; never retry on 429/401 to preserve free quota
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptMessages: ChatMessage[] =
      attempt === 0
        ? messages
        : [
            ...messages,
            {
              role: "user",
              content:
                "Your previous response was not valid JSON matching the requested schema. Reply with ONLY the raw valid JSON object, with zero extra commentary or markdown fences.",
            },
          ];

    const result = await callLLMText(attemptMessages, options);

    try {
      const parsedJson = extractJsonFromLlmText(result.text);
      const validated = schema.safeParse(parsedJson);
      if (validated.success) {
        return {
          data: validated.data,
          model: result.model,
          latencyMs: result.latencyMs,
        };
      }
      lastError = new AIProviderError(
        "INVALID_JSON",
        `JSON schema mismatch: ${validated.error.issues[0]?.message || "invalid fields"}`
      );
    } catch (err) {
      lastError = new AIProviderError(
        "INVALID_JSON",
        err instanceof Error ? err.message : "Failed to parse JSON from model output."
      );
    }
  }

  throw lastError instanceof AIProviderError
    ? lastError
    : new AIProviderError("INVALID_JSON", "Model failed to return valid JSON.");
}
