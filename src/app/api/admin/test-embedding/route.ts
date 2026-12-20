import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { generateEmbedding } from "@/lib/ai/embeddings";
import { getRuntimeAIConfig } from "@/lib/settings";

export async function POST() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const config = await getRuntimeAIConfig();
  if (config.embeddingMode === "disabled") {
    return NextResponse.json({
      ok: true,
      mode: "disabled",
      modelId: "disabled",
      dimensions: 0,
      latencyMs: 0,
      message: "Embeddings are disabled. Keyword/Skill-Tag fallback mode is active.",
    });
  }

  try {
    const result = await generateEmbedding(
      "Built REST APIs with Node.js, TypeScript, and PostgreSQL.",
      { throwOnError: true }
    );

    if (!result) {
      return NextResponse.json(
        { ok: false, error: "Embedding engine returned an empty result." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      mode: config.embeddingMode,
      modelId: result.modelId,
      dimensions: result.vector.length,
      latencyMs: result.latencyMs,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        mode: config.embeddingMode,
        error:
          error instanceof Error
            ? error.message
            : "Failed to test embedding engine.",
      },
      { status: 502 }
    );
  }
}
