import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UpdateWorkBulletSchema } from "@/lib/validators/vault";
import { generateEmbedding } from "@/lib/ai/embeddings";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.workBullet.findFirst({
    where: {
      id,
      experience: { userId: auth.user.id },
    },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Work bullet not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = UpdateWorkBulletSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid work bullet" },
      { status: 400 }
    );
  }

  const embedText = `${parsed.data.actionText} ${parsed.data.metricText ?? ""} Skills: ${parsed.data.skillTags.join(", ")}`;
  const embedResult = await generateEmbedding(embedText);

  const bullet = await prisma.workBullet.update({
    where: { id },
    data: {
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

  return NextResponse.json({
    bullet: { ...bullet, hasEmbedding: Boolean(embedResult) },
    embeddingStatus: embedResult ? "indexed" : "pending",
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const deleted = await prisma.workBullet.deleteMany({
    where: {
      id,
      experience: { userId: auth.user.id },
    },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Work bullet not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
