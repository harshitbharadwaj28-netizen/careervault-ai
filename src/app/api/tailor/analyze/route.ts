import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AnalyzeRequestSchema, ParsedJDSchema } from "@/lib/validators/tailor";
import { callLLMJson } from "@/lib/ai/llm";
import { AIProviderError } from "@/lib/ai/errors";
import { generateEmbedding } from "@/lib/ai/embeddings";
import { getActiveModelIdFromConfig, getRuntimeAIConfig } from "@/lib/settings";
import { extractJDFallback, ParsedJD } from "@/lib/matching/fallback-parser";
import {
  computeATSScore,
  formatBulletText,
  rankAndHandPickBullets,
} from "@/lib/matching/scorer";
import { normalizeSkillList } from "@/lib/matching/skill-normalizer";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsedInput = AnalyzeRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      { error: parsedInput.error.issues[0]?.message || "Invalid JD input" },
      { status: 400 }
    );
  }

  const { companyName, roleTitle, rawJD } = parsedInput.data;

  const experiences = await prisma.experience.findMany({
    where: { userId: auth.user.id },
    orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }],
    include: {
      bullets: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const allBullets = experiences.flatMap((e) => e.bullets);
  if (experiences.length === 0 || allBullets.length === 0) {
    return NextResponse.json(
      {
        error:
          "Your Career Vault has no work bullets yet. Add at least one experience and work bullet before tailoring.",
      },
      { status: 400 }
    );
  }

  const runtimeConfig = await getRuntimeAIConfig();
  const activeModelId = getActiveModelIdFromConfig(runtimeConfig);

  let parsedJD: ParsedJD;
  let parserMode: "llm" | "keyword_fallback" = "llm";
  let warning: string | null = null;

  try {
    const llmResult = await callLLMJson(
      [
        {
          role: "system",
          content:
            "You are a precise Job Description analyzer. Extract skills and responsibilities strictly as JSON with keys: requiredSkills (string[]), preferredSkills (string[]), softSkills (string[]), responsibilities (string[]), seniority (string), keyActionVerbs (string[]). Output JSON only.",
        },
        {
          role: "user",
          content: `Company: ${companyName}\nRole: ${roleTitle}\n\nJob Description:\n${rawJD.slice(0, 8000)}`,
        },
      ],
      ParsedJDSchema,
      { temperature: 0.1, maxTokens: 4096 }
    );
    parsedJD = {
      requiredSkills: llmResult.data.requiredSkills ?? [],
      preferredSkills: llmResult.data.preferredSkills ?? [],
      softSkills: llmResult.data.softSkills ?? [],
      responsibilities: llmResult.data.responsibilities ?? [],
      seniority: llmResult.data.seniority ?? "Entry-Level / Junior",
      keyActionVerbs: llmResult.data.keyActionVerbs ?? [],
    };
    if (
      parsedJD.requiredSkills.length === 0 &&
      parsedJD.preferredSkills.length === 0
    ) {
      const fb = extractJDFallback(rawJD);
      parsedJD.requiredSkills = fb.requiredSkills;
      parsedJD.preferredSkills = fb.preferredSkills;
    }
  } catch (err) {
    if (!runtimeConfig.enableKeywordFallback) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Failed to parse Job Description with LLM.",
        },
        { status: 502 }
      );
    }
    parsedJD = extractJDFallback(rawJD);
    parserMode = "keyword_fallback";
    warning =
      err instanceof AIProviderError
        ? `${err.message} Analyzed using deterministic keyword extraction.`
        : "LLM unavailable — analyzed using deterministic keyword extraction.";
  }

  const jdEmbedText = `${roleTitle} at ${companyName}. Required: ${parsedJD.requiredSkills.join(", ")}. Preferred: ${parsedJD.preferredSkills.join(", ")}. Responsibilities: ${parsedJD.responsibilities.join(" ")}`;
  const jdEmbedResult = await generateEmbedding(jdEmbedText);
  const jdVector = jdEmbedResult?.vector ?? null;

  const rankedExperiences = rankAndHandPickBullets(
    experiences,
    parsedJD,
    jdVector,
    activeModelId,
    4
  );

  // Strip raw float vectors from API response
  const sanitizedRanked = rankedExperiences.map((exp) => ({
    ...exp,
    bullets: exp.bullets.map(({ embedding: _emb, ...rest }) => {
      void _emb;
      return rest;
    }),
  }));

  const scoringMode = sanitizedRanked.some((e) =>
    e.bullets.some((b) => b.scoringMode === "hybrid")
  )
    ? "hybrid"
    : "keyword_fallback";

  // Baseline = unfiltered chronological generic subset (first 3 bullets per experience)
  const baselineBullets = experiences.flatMap((e) =>
    e.bullets.slice(0, 3).map((b) => formatBulletText(b.actionText, b.metricText))
  );
  const allVaultSkills = Array.from(
    new Set(allBullets.flatMap((b) => b.skillTags))
  );
  const baselineText = baselineBullets.join(" ");
  const baselineEmbed =
    jdVector && scoringMode === "hybrid"
      ? await generateEmbedding(baselineText)
      : null;

  const baselineAts = computeATSScore(baselineText, allVaultSkills, parsedJD, {
    resumeVector: baselineEmbed?.vector ?? null,
    jdVector,
  });

  // Hand-picked initial ATS score
  const selectedBullets = sanitizedRanked.flatMap((e) =>
    e.bullets.filter((b) => b.autoSelected)
  );
  const selectedText = selectedBullets.map((b) => b.fullText).join(" ");
  const selectedSkills = Array.from(
    new Set(selectedBullets.flatMap((b) => b.skillTags))
  );
  const selectedEmbed =
    jdVector && scoringMode === "hybrid" && selectedText.trim()
      ? await generateEmbedding(selectedText)
      : null;

  const handPickedAts = computeATSScore(
    selectedText,
    selectedSkills.length > 0 ? selectedSkills : allVaultSkills,
    parsedJD,
    {
      resumeVector: selectedEmbed?.vector ?? null,
      jdVector,
    }
  );

  // Smart sort vault skills: JD-matched first
  const jdAllNorm = new Set(
    normalizeSkillList([...parsedJD.requiredSkills, ...parsedJD.preferredSkills])
  );
  const sortedVaultSkills = [...allVaultSkills].sort((a, b) => {
    const aHit = jdAllNorm.has(normalizeSkillList([a])[0]) ? 1 : 0;
    const bHit = jdAllNorm.has(normalizeSkillList([b])[0]) ? 1 : 0;
    return bHit - aHit || a.localeCompare(b);
  });

  return NextResponse.json({
    parsedJD,
    parserMode,
    scoringMode,
    warning,
    baselineAts,
    handPickedAts,
    allVaultSkills: sortedVaultSkills,
    rankedExperiences: sanitizedRanked,
  });
}
