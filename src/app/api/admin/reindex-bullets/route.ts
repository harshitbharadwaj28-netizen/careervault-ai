import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateEmbedding, getActiveEmbeddingModelId } from "@/lib/ai/embeddings";

export async function POST() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const activeModelId = await getActiveEmbeddingModelId();
  if (activeModelId === "disabled") {
    return NextResponse.json(
      {
        error:
          "Embedding mode is currently Disabled. Switch to Local or Cloud before re-indexing.",
      },
      { status: 400 }
    );
  }

  const bullets = await prisma.workBullet.findMany({
    where: {
      OR: [
        { embeddingModel: null },
        { embeddingModel: { not: activeModelId } },
      ],
    },
    select: {
      id: true,
      actionText: true,
      metricText: true,
      skillTags: true,
    },
  });

  let updated = 0;
  let failed = 0;

  for (const bullet of bullets) {
    const input = `${bullet.actionText} ${bullet.metricText ?? ""} Skills: ${bullet.skillTags.join(", ")}`;
    const result = await generateEmbedding(input);
    if (result) {
      await prisma.workBullet.update({
        where: { id: bullet.id },
        data: {
          embedding: result.vector,
          embeddingModel: result.modelId,
        },
      });
      updated += 1;
    } else {
      failed += 1;
    }
  }

  const totalBullets = await prisma.workBullet.count();
  const indexedWithActiveModel = await prisma.workBullet.count({
    where: { embeddingModel: activeModelId },
  });

  return NextResponse.json({
    ok: failed === 0,
    processed: bullets.length,
    updated,
    failed,
    activeModelId,
    health: {
      activeModelId,
      totalBullets,
      indexedWithActiveModel,
      staleOrMissingCount: Math.max(0, totalBullets - indexedWithActiveModel),
    },
  });
}
