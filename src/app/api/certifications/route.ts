import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CertificationSchema } from "@/lib/validators/profile";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const certifications = await prisma.certification.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ certifications });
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

  const parsed = CertificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid certification entry" },
      { status: 400 }
    );
  }

  const certification = await prisma.certification.create({
    data: {
      userId: auth.user.id,
      title: parsed.data.title,
      issuer: parsed.data.issuer,
      issueDate: parsed.data.issueDate || null,
      expiryDate: parsed.data.expiryDate || null,
      credentialUrl: parsed.data.credentialUrl || null,
    },
  });

  return NextResponse.json({ certification }, { status: 201 });
}
