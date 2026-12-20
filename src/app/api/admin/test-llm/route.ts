import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { callLLMJson } from "@/lib/ai/llm";
import { AIProviderError } from "@/lib/ai/errors";

const PingSchema = z.object({ ok: z.boolean() });

export async function POST() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const result = await callLLMJson(
      [
        {
          role: "system",
          content: "You are a health check endpoint. Return ONLY valid JSON.",
        },
        {
          role: "user",
          content: 'Reply with exactly: {"ok": true}',
        },
      ],
      PingSchema,
      { temperature: 0, maxTokens: 1024, timeoutMs: 120_000 }
    );

    return NextResponse.json({
      ok: result.data.ok,
      model: result.model,
      latencyMs: result.latencyMs,
    });
  } catch (error) {
    if (error instanceof AIProviderError) {
      return NextResponse.json(
        { ok: false, code: error.code, error: error.message },
        { status: error.code === "MISSING_KEY" ? 400 : 502 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Unexpected error testing LLM connection." },
      { status: 500 }
    );
  }
}
