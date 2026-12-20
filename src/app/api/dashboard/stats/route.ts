import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const userId = auth.user.id;

  const [user, eduCount, certCount, experiences, applications] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          name: true,
          headline: true,
          phone: true,
          location: true,
          linkedinUrl: true,
          githubUrl: true,
          portfolioUrl: true,
        },
      }),
      prisma.education.count({ where: { userId } }),
      prisma.certification.count({ where: { userId } }),
      prisma.experience.findMany({
        where: { userId },
        select: {
          id: true,
          type: true,
          bullets: {
            select: {
              id: true,
              skillTags: true,
              embeddingModel: true,
            },
          },
        },
      }),
      prisma.jobApplication.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          companyName: true,
          roleTitle: true,
          baselineScore: true,
          tailoredScore: true,
          status: true,
          updatedAt: true,
          generatedResume: {
            select: { id: true, versionNumber: true },
          },
        },
      }),
    ]);

  const byType = { JOB: 0, INTERN: 0, PROJECT: 0 };
  let totalBullets = 0;
  let indexedBullets = 0;
  const skillCounts = new Map<string, { label: string; count: number }>();

  for (const exp of experiences) {
    byType[exp.type] += 1;
    for (const b of exp.bullets) {
      totalBullets += 1;
      if (b.embeddingModel && b.embeddingModel !== "disabled") {
        indexedBullets += 1;
      }
      const seenInBullet = new Set<string>();
      for (const rawSkill of b.skillTags) {
        const key = rawSkill.trim().toLowerCase();
        if (!key || seenInBullet.has(key)) continue;
        seenInBullet.add(key);
        const existing = skillCounts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          skillCounts.set(key, { label: rawSkill.trim(), count: 1 });
        }
      }
    }
  }

  const skillProofBreakdown = Array.from(skillCounts.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 10);

  const scoredApps = applications.filter(
    (a) => typeof a.tailoredScore === "number"
  );
  const averageTailoredScore =
    scoredApps.length > 0
      ? Math.round(
          scoredApps.reduce((acc, a) => acc + (a.tailoredScore ?? 0), 0) /
            scoredApps.length
        )
      : null;

  const avgBaselineList = applications.filter(
    (a) => typeof a.baselineScore === "number"
  );
  const averageBaselineScore =
    avgBaselineList.length > 0
      ? Math.round(
          avgBaselineList.reduce((acc, a) => acc + (a.baselineScore ?? 0), 0) /
            avgBaselineList.length
        )
      : null;

  const completenessChecks = [
    Boolean(user?.headline),
    Boolean(user?.phone),
    Boolean(user?.location),
    Boolean(user?.linkedinUrl || user?.githubUrl),
    eduCount > 0,
    experiences.length > 0,
    totalBullets >= 3,
  ];
  const profileCompleteness = Math.round(
    (completenessChecks.filter(Boolean).length / completenessChecks.length) * 100
  );

  const byStatus: Record<string, number> = {
    DRAFT: 0,
    APPLIED: 0,
    INTERVIEWING: 0,
    OFFER: 0,
    REJECTED: 0,
  };
  for (const app of applications) {
    byStatus[app.status] = (byStatus[app.status] || 0) + 1;
  }

  return NextResponse.json({
    totalExperiences: experiences.length,
    experiencesByType: byType,
    totalBullets,
    indexedBullets,
    uniqueSkillsCount: skillCounts.size,
    educationCount: eduCount,
    certificationCount: certCount,
    tailoredResumesCount: applications.length,
    averageBaselineScore,
    averageTailoredScore,
    averageScoreGain:
      averageTailoredScore !== null && averageBaselineScore !== null
        ? averageTailoredScore - averageBaselineScore
        : null,
    profileCompleteness,
    applicationsByStatus: byStatus,
    skillProofBreakdown,
    recentApplications: applications.slice(0, 5),
  });
}
