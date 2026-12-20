import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EducationSchema } from "@/lib/validators/profile";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.education.findFirst({
    where: { id, userId: auth.user.id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Education record not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = EducationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid education entry" },
      { status: 400 }
    );
  }

  const education = await prisma.education.update({
    where: { id },
    data: {
      institution: parsed.data.institution,
      degree: parsed.data.degree,
      fieldOfStudy: parsed.data.fieldOfStudy || null,
      startYear: parsed.data.startYear,
      endYear: parsed.data.endYear ?? null,
      grade: parsed.data.grade || null,
    },
  });

  return NextResponse.json({ education });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const deleted = await prisma.education.deleteMany({
    where: { id, userId: auth.user.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Education record not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
