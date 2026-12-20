import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EducationSchema } from "@/lib/validators/profile";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const educations = await prisma.education.findMany({
    where: { userId: auth.user.id },
    orderBy: [{ startYear: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ educations });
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

  const parsed = EducationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid education entry" },
      { status: 400 }
    );
  }

  const education = await prisma.education.create({
    data: {
      userId: auth.user.id,
      institution: parsed.data.institution,
      degree: parsed.data.degree,
      fieldOfStudy: parsed.data.fieldOfStudy || null,
      startYear: parsed.data.startYear,
      endYear: parsed.data.endYear ?? null,
      grade: parsed.data.grade || null,
    },
  });

  return NextResponse.json({ education }, { status: 201 });
}
