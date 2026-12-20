import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getActiveModelIdFromConfig,
  getRuntimeAIConfig,
  getSanitizedAIConfig,
  saveAIConfig,
} from "@/lib/settings";
import { validateExternalApiUrl } from "@/lib/url-guard";
import { UpdateAISettingsSchema } from "@/lib/validators/settings";

async function getEmbeddingHealth() {
  const runtime = await getRuntimeAIConfig();
  const activeModelId = getActiveModelIdFromConfig(runtime);

  const [totalBullets, indexedWithActiveModel] = await Promise.all([
    prisma.workBullet.count(),
    activeModelId === "disabled"
      ? Promise.resolve(0)
      : prisma.workBullet.count({
          where: { embeddingModel: activeModelId },
        }),
  ]);

  return {
    activeModelId,
    totalBullets,
    indexedWithActiveModel,
    staleOrMissingCount: Math.max(0, totalBullets - indexedWithActiveModel),
  };
}

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const [config, health] = await Promise.all([
      getSanitizedAIConfig(),
      getEmbeddingHealth(),
    ]);
    return NextResponse.json({ config, health });
  } catch (error) {
    console.error("[GET /api/admin/settings]", error);
    return NextResponse.json(
      { error: "Failed to load admin settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = UpdateAISettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings payload" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const llmUrlCheck = validateExternalApiUrl(data.llmBaseUrl);
  if (!llmUrlCheck.valid) {
    return NextResponse.json(
      { error: `LLM Base URL: ${llmUrlCheck.reason}` },
      { status: 400 }
    );
  }
  data.llmBaseUrl = llmUrlCheck.normalized!;

  if (
    data.embeddingMode === "cloud" &&
    data.cloudEmbeddingProvider !== "gemini" &&
    data.cloudEmbeddingBaseUrl
  ) {
    const embedUrlCheck = validateExternalApiUrl(data.cloudEmbeddingBaseUrl);
    if (!embedUrlCheck.valid) {
      return NextResponse.json(
        { error: `Cloud Embedding Base URL: ${embedUrlCheck.reason}` },
        { status: 400 }
      );
    }
    data.cloudEmbeddingBaseUrl = embedUrlCheck.normalized!;
  }

  try {
    const config = await saveAIConfig(data);
    const health = await getEmbeddingHealth();
    return NextResponse.json({ config, health });
  } catch (error) {
    console.error("[PATCH /api/admin/settings]", error);
    return NextResponse.json(
      { error: "Failed to save admin settings." },
      { status: 500 }
    );
  }
}
