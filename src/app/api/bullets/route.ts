import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WorkBulletSchema } from "@/lib/validators/vault";
import { generateEmbedding } from "@/lib/ai/embeddings";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = WorkBulletSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid work bullet" },
      { status: 400 }
    );
  }

  // Strictly verify parent experience ownership
  const experience = await prisma.experience.findFirst({
    where: { id: parsed.data.experienceId, userId: auth.user.id },
    select: { id: true },
  });
  if (!experience) {
    return NextResponse.json({ error: "Experience not found" }, { status: 404 });
  }

  // Non-blocking embedding generation: bullet always saves even if AI is offline
  const embedText = `${parsed.data.actionText} ${parsed.data.metricText ?? ""} Skills: ${parsed.data.skillTags.join(", ")}`;
  const embedResult = await generateEmbedding(embedText);

  const bullet = await prisma.workBullet.create({
    data: {
      experienceId: experience.id,
      actionText: parsed.data.actionText,
      metricText: parsed.data.metricText || null,
      skillTags: parsed.data.skillTags,
      embedding: embedResult ? embedResult.vector : [],
      embeddingModel: embedResult ? embedResult.modelId : null,
    },
    select: {
      id: true,
      experienceId: true,
      actionText: true,
      metricText: true,
      skillTags: true,
      embeddingModel: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json(
    {
      bullet: { ...bullet, hasEmbedding: Boolean(embedResult) },
      embeddingStatus: embedResult ? "indexed" : "pending",
    },
    { status: 201 }
  );
}
