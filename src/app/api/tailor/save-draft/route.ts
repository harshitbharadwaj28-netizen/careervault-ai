import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SaveDraftSchema } from "@/lib/validators/tailor";
import { DEFAULT_RESUME_DESIGN_CONFIG } from "@/lib/resume/design-schema";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = SaveDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid draft payload" },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    // Atomic ACID transaction so we never create orphan JobApplications
    const created = await prisma.$transaction(async (tx) => {
      const application = await tx.jobApplication.create({
        data: {
          userId: auth.user.id,
          companyName: data.companyName,
          roleTitle: data.roleTitle,
          rawJD: data.rawJD,
          extractedSkills: data.parsedJD,
          baselineScore: data.baselineScore,
          tailoredScore: data.tailoredScore,
          status: "DRAFT",
        },
      });

      const resume = await tx.generatedResume.create({
        data: {
          jobApplicationId: application.id,
          tailoredSummary: data.tailoredSummary,
          selectedSkills: data.selectedSkills,
          selectedBulletsJson: data.selectedBulletsJson,
          designConfigJson: data.designConfigJson ?? DEFAULT_RESUME_DESIGN_CONFIG,
          versionNumber: 1,
        },
      });

      return { applicationId: application.id, resumeId: resume.id };
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tailor/save-draft]", error);
    return NextResponse.json(
      { error: "Failed to save tailored resume draft." },
      { status: 500 }
    );
  }
}
