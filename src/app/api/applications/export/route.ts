import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildCsv } from "@/lib/export/csv";

interface ExtractedSkillsShape {
  requiredSkills?: string[];
  preferredSkills?: string[];
}

interface ExpSnapshotShape {
  enabled?: boolean;
  bullets?: Array<{ enabled?: boolean }>;
}

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "json" ? "json" : "csv";

  const rows = await prisma.jobApplication.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "asc" },
    include: {
      generatedResume: {
        select: {
          versionNumber: true,
          selectedBulletsJson: true,
          selectedSkills: true,
        },
      },
    },
  });

  const records = rows.map((row) => {
    const extracted = (row.extractedSkills || {}) as ExtractedSkillsShape;
    const reqSkills = Array.isArray(extracted.requiredSkills)
      ? extracted.requiredSkills
      : [];
    const selectedSkills = row.generatedResume?.selectedSkills || [];
    const selectedLower = new Set(selectedSkills.map((s) => s.toLowerCase()));
    const matchedReq = reqSkills.filter((s) =>
      selectedLower.has(s.toLowerCase())
    ).length;

    const exps = Array.isArray(row.generatedResume?.selectedBulletsJson)
      ? (row.generatedResume?.selectedBulletsJson as ExpSnapshotShape[])
      : [];
    const selectedBulletsCount = exps.reduce((sum, e) => {
      if (!e.enabled || !Array.isArray(e.bullets)) return sum;
      return sum + e.bullets.filter((b) => b.enabled).length;
    }, 0);

    const delta =
      row.tailoredScore !== null && row.baselineScore !== null
        ? Math.round(row.tailoredScore - row.baselineScore)
        : null;

    return {
      applicationId: row.id,
      companyName: row.companyName,
      roleTitle: row.roleTitle,
      createdAt: row.createdAt.toISOString(),
      status: row.status,
      baselineAtsScore: row.baselineScore,
      tailoredAtsScore: row.tailoredScore,
      scoreDelta: delta,
      requiredSkillsCount: reqSkills.length,
      matchedRequiredSkillsCount: matchedReq,
      missingRequiredSkillsCount: Math.max(0, reqSkills.length - matchedReq),
      selectedBulletsCount,
      resumeVersion: row.generatedResume?.versionNumber ?? null,
    };
  });

  if (format === "json") {
    return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), records }, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="careervault-evaluation-metrics.json"',
      },
    });
  }

  const headers = [
    "applicationId",
    "companyName",
    "roleTitle",
    "createdAt",
    "status",
    "baselineAtsScore",
    "tailoredAtsScore",
    "scoreDelta",
    "requiredSkillsCount",
    "matchedRequiredSkillsCount",
    "missingRequiredSkillsCount",
    "selectedBulletsCount",
    "resumeVersion",
  ];
  const csvRows = records.map((r) => [
    r.applicationId,
    r.companyName,
    r.roleTitle,
    r.createdAt,
    r.status,
    r.baselineAtsScore,
    r.tailoredAtsScore,
    r.scoreDelta,
    r.requiredSkillsCount,
    r.matchedRequiredSkillsCount,
    r.missingRequiredSkillsCount,
    r.selectedBulletsCount,
    r.resumeVersion,
  ]);

  const csvBody = buildCsv(headers, csvRows);
  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="careervault-evaluation-metrics.csv"',
    },
  });
}
