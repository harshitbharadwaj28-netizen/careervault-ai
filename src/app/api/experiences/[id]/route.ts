import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExperienceSchema } from "@/lib/validators/vault";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.experience.findFirst({
    where: { id, userId: auth.user.id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Experience not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = ExperienceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid experience data" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const experience = await prisma.experience.update({
    where: { id },
    data: {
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

  return NextResponse.json({ experience });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const deleted = await prisma.experience.deleteMany({
    where: { id, userId: auth.user.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Experience not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
