import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CertificationSchema } from "@/lib/validators/profile";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.certification.findFirst({
    where: { id, userId: auth.user.id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Certification record not found" },
      { status: 404 }
    );
  }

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

  const certification = await prisma.certification.update({
    where: { id },
    data: {
      title: parsed.data.title,
      issuer: parsed.data.issuer,
      issueDate: parsed.data.issueDate || null,
      expiryDate: parsed.data.expiryDate || null,
      credentialUrl: parsed.data.credentialUrl || null,
    },
  });

  return NextResponse.json({ certification });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const deleted = await prisma.certification.deleteMany({
    where: { id, userId: auth.user.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json(
      { error: "Certification record not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
