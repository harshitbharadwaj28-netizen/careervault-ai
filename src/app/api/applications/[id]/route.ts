import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const PatchApplicationSchema = z.object({
  status: z
    .enum(["DRAFT", "APPLIED", "INTERVIEWING", "OFFER", "REJECTED"])
    .optional(),
  companyName: z.string().trim().min(1).max(120).optional(),
  roleTitle: z.string().trim().min(2).max(140).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.jobApplication.findFirst({
    where: { id, userId: auth.user.id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = PatchApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const application = await prisma.jobApplication.update({
    where: { id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.companyName ? { companyName: parsed.data.companyName } : {}),
      ...(parsed.data.roleTitle ? { roleTitle: parsed.data.roleTitle } : {}),
    },
    select: {
      id: true,
      companyName: true,
      roleTitle: true,
      status: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ application });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const deleted = await prisma.jobApplication.deleteMany({
    where: { id, userId: auth.user.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
