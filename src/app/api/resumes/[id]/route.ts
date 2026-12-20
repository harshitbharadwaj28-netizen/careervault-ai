import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_RESUME_DESIGN_CONFIG,
  ResumeDesignConfigSchema,
} from "@/lib/resume/design-schema";
import { SelectedExperienceSnapshotSchema } from "@/lib/validators/tailor";

const PatchResumeSchema = z.object({
  tailoredSummary: z.string().max(1200),
  selectedSkills: z.array(z.string().max(60)).max(60),
  selectedBulletsJson: z.array(SelectedExperienceSnapshotSchema),
  designConfigJson: ResumeDesignConfigSchema,
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const resume = await prisma.generatedResume.findFirst({
    where: {
      id,
      jobApplication: { userId: auth.user.id },
    },
    include: {
      jobApplication: {
        select: {
          id: true,
          companyName: true,
          roleTitle: true,
          baselineScore: true,
          tailoredScore: true,
          status: true,
          extractedSkills: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!resume) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  const [profile, education, certifications] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.user.id },
      select: {
        name: true,
        email: true,
        headline: true,
        phone: true,
        location: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
      },
    }),
    prisma.education.findMany({
      where: { userId: auth.user.id },
      orderBy: [{ startYear: "desc" }],
    }),
    prisma.certification.findMany({
      where: { userId: auth.user.id },
      orderBy: [{ createdAt: "desc" }],
    }),
  ]);

  const parsedDesign = ResumeDesignConfigSchema.safeParse(resume.designConfigJson);

  return NextResponse.json({
    resume: {
      id: resume.id,
      jobApplicationId: resume.jobApplicationId,
      tailoredSummary: resume.tailoredSummary,
      selectedSkills: resume.selectedSkills,
      selectedBulletsJson: resume.selectedBulletsJson,
      designConfigJson: parsedDesign.success
        ? parsedDesign.data
        : DEFAULT_RESUME_DESIGN_CONFIG,
      versionNumber: resume.versionNumber,
      updatedAt: resume.updatedAt,
    },
    application: resume.jobApplication,
    profile,
    education,
    certifications,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.generatedResume.findFirst({
    where: {
      id,
      jobApplication: { userId: auth.user.id },
    },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = PatchResumeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid resume design payload" },
      { status: 400 }
    );
  }

  // Safely updates ONLY GeneratedResume — never mutates Master Career Vault!
  const updated = await prisma.generatedResume.update({
    where: { id },
    data: {
      tailoredSummary: parsed.data.tailoredSummary,
      selectedSkills: parsed.data.selectedSkills,
      selectedBulletsJson: parsed.data.selectedBulletsJson,
      designConfigJson: parsed.data.designConfigJson,
      versionNumber: { increment: 1 },
    },
    select: {
      id: true,
      versionNumber: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ resume: updated });
}
