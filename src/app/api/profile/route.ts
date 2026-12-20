import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UpdateProfileSchema } from "@/lib/validators/profile";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const profile = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      headline: true,
      phone: true,
      location: true,
      linkedinUrl: true,
      githubUrl: true,
      portfolioUrl: true,
    },
  });

  if (!profile) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile data" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const profile = await prisma.user.update({
    where: { id: auth.user.id },
    data: {
      name: data.name,
      headline: data.headline || null,
      phone: data.phone || null,
      location: data.location || null,
      linkedinUrl: data.linkedinUrl || null,
      githubUrl: data.githubUrl || null,
      portfolioUrl: data.portfolioUrl || null,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      headline: true,
      phone: true,
      location: true,
      linkedinUrl: true,
      githubUrl: true,
      portfolioUrl: true,
    },
  });

  return NextResponse.json({ profile });
}
