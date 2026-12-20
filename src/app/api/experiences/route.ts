import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExperienceSchema } from "@/lib/validators/vault";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const experiences = await prisma.experience.findMany({
    where: { userId: auth.user.id },
    orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }],
    include: {
      bullets: {
        orderBy: { createdAt: "asc" },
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
      },
    },
  });

  // Never leak raw embedding vectors in list responses
  const shaped = experiences.map((exp) => ({
    ...exp,
    bullets: exp.bullets.map((b) => ({
      ...b,
      hasEmbedding: Boolean(b.embeddingModel && b.embeddingModel !== "disabled"),
    })),
  }));

  return NextResponse.json({ experiences: shaped });
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = ExperienceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid experience entry" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const experience = await prisma.experience.create({
    data: {
      userId: auth.user.id,
      type: data.type,
      title: data.title,
      organization: data.organization,
      location: data.location || null,
      startDate: data.startDate,
      endDate: data.isCurrent ? null : data.endDate || null,
      isCurrent: data.isCurrent,
      url: data.url || null,
    },
  });

  return NextResponse.json({ experience: { ...experience, bullets: [] } }, { status: 201 });
}
