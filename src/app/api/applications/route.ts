import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ApplicationStatus } from "@prisma/client";

const VALID_STATUSES = new Set<string>([
  "DRAFT",
  "APPLIED",
  "INTERVIEWING",
  "OFFER",
  "REJECTED",
]);

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const statusParam = (searchParams.get("status") || "").trim().toUpperCase();
  const sort = searchParams.get("sort") || "newest";

  const where: {
    userId: string;
    status?: ApplicationStatus;
  } = { userId: auth.user.id };

  if (statusParam && VALID_STATUSES.has(statusParam)) {
    where.status = statusParam as ApplicationStatus;
  }

  const rows = await prisma.jobApplication.findMany({
    where,
    orderBy:
      sort === "score_desc"
        ? [{ tailoredScore: "desc" }, { updatedAt: "desc" }]
        : sort === "company"
        ? [{ companyName: "asc" }]
        : [{ updatedAt: "desc" }],
    select: {
      id: true,
      companyName: true,
      roleTitle: true,
      baselineScore: true,
      tailoredScore: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      generatedResume: {
        select: {
          id: true,
          versionNumber: true,
          updatedAt: true,
        },
      },
    },
  });

  const filtered = q
    ? rows.filter(
        (r) =>
          r.companyName.toLowerCase().includes(q) ||
          r.roleTitle.toLowerCase().includes(q)
      )
    : rows;

  const applications = filtered.map((r) => ({
    ...r,
    scoreDelta:
      r.tailoredScore !== null && r.baselineScore !== null
        ? Math.round(r.tailoredScore - r.baselineScore)
        : null,
  }));

  // Top-level summary always computed over all user applications
  const allRows = await prisma.jobApplication.findMany({
    where: { userId: auth.user.id },
    select: {
      status: true,
      baselineScore: true,
      tailoredScore: true,
    },
  });

  const byStatus: Record<string, number> = {
    DRAFT: 0,
    APPLIED: 0,
    INTERVIEWING: 0,
    OFFER: 0,
    REJECTED: 0,
  };
  let baseSum = 0;
  let baseCount = 0;
  let tailSum = 0;
  let tailCount = 0;

  for (const r of allRows) {
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    if (typeof r.baselineScore === "number") {
      baseSum += r.baselineScore;
      baseCount += 1;
    }
    if (typeof r.tailoredScore === "number") {
      tailSum += r.tailoredScore;
      tailCount += 1;
    }
  }

  const avgBaseline = baseCount > 0 ? Math.round(baseSum / baseCount) : null;
  const avgTailored = tailCount > 0 ? Math.round(tailSum / tailCount) : null;

  return NextResponse.json({
    applications,
    summary: {
      total: allRows.length,
      byStatus,
      avgBaseline,
      avgTailored,
      avgImprovement:
        avgTailored !== null && avgBaseline !== null
          ? avgTailored - avgBaseline
          : null,
    },
  });
}
