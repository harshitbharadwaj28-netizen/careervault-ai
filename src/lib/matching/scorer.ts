import { cosineSimilarity } from "@/lib/matching/cosine";
import {
  computeTokenOverlap,
  normalizeSkill,
  normalizeSkillList,
} from "@/lib/matching/skill-normalizer";
import { KNOWN_TECH_SKILLS, ParsedJD } from "@/lib/matching/fallback-parser";

export interface BulletForScoring {
  id: string;
  experienceId: string;
  actionText: string;
  metricText: string | null;
  skillTags: string[];
  embedding: number[];
  embeddingModel: string | null;
}

export interface ExperienceForScoring {
  id: string;
  type: "JOB" | "INTERN" | "PROJECT";
  title: string;
  organization: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  url: string | null;
  bullets: BulletForScoring[];
}

export interface ScoredBullet extends BulletForScoring {
  fullText: string;
  semanticScore: number | null;
  skillOverlapScore: number;
  relevanceScore: number;
  scoringMode: "hybrid" | "keyword_fallback";
  matchedSkills: string[];
  autoSelected: boolean;
}

export interface RankedExperience extends Omit<ExperienceForScoring, "bullets"> {
  bullets: ScoredBullet[];
}

export interface ATSScoreResult {
  score: number;
  requiredMatched: string[];
  requiredMissing: string[];
  preferredMatched: string[];
  preferredMissing: string[];
  breakdown: {
    requiredCoverage: number;
    preferredCoverage: number;
    semanticOrKeyword: number;
  };
}

export function formatBulletText(actionText: string, metricText: string | null): string {
  const action = actionText.trim().replace(/[.;]+$/, "");
  const metric = (metricText || "").trim();
  if (!metric) return `${action}.`;
  return `${action}, ${metric.charAt(0).toLowerCase()}${metric.slice(1).replace(/[.;]+$/, "")}.`;
}

function getBulletSkillSet(bullet: { actionText: string; metricText: string | null; skillTags: string[] }): Set<string> {
  const set = new Set(normalizeSkillList(bullet.skillTags));
  const combined = `${bullet.actionText} ${bullet.metricText ?? ""}`.toLowerCase();
  for (const skill of KNOWN_TECH_SKILLS) {
    const norm = normalizeSkill(skill);
    if (combined.includes(skill.toLowerCase())) {
      set.add(norm);
    }
  }
  return set;
}

export function scoreBulletAgainstJD(
  bullet: BulletForScoring,
  parsedJD: ParsedJD,
  jdVector: number[] | null,
  activeModelId: string
): ScoredBullet {
  const fullText = formatBulletText(bullet.actionText, bullet.metricText);
  const bulletSkillSet = getBulletSkillSet(bullet);

  const reqNorms = normalizeSkillList(parsedJD.requiredSkills);
  const prefNorms = normalizeSkillList(parsedJD.preferredSkills);

  const matchedSkills: string[] = [];
  let weightedHits = 0;
  let weightedTotal = 0;

  for (const r of reqNorms) {
    weightedTotal += 2;
    if (bulletSkillSet.has(r) || fullText.toLowerCase().includes(r)) {
      weightedHits += 2;
      matchedSkills.push(r);
    }
  }
  for (const p of prefNorms) {
    weightedTotal += 1;
    if (bulletSkillSet.has(p) || fullText.toLowerCase().includes(p)) {
      weightedHits += 1;
      matchedSkills.push(p);
    }
  }

  const skillOverlapScore =
    weightedTotal > 0 ? Math.min(1, weightedHits / Math.min(weightedTotal, 8)) : 0;

  const canUseHybrid =
    Boolean(jdVector) &&
    activeModelId !== "disabled" &&
    bullet.embeddingModel === activeModelId &&
    bullet.embedding.length > 0;

  const semanticScore = canUseHybrid
    ? cosineSimilarity(bullet.embedding, jdVector!)
    : null;

  let relevanceScore: number;
  let scoringMode: "hybrid" | "keyword_fallback";

  if (semanticScore !== null) {
    relevanceScore = Math.round(100 * (0.7 * semanticScore + 0.3 * skillOverlapScore));
    scoringMode = "hybrid";
  } else {
    const jdRespText = `${parsedJD.requiredSkills.join(" ")} ${parsedJD.preferredSkills.join(" ")} ${parsedJD.responsibilities.join(" ")}`;
    const tokenOverlap = computeTokenOverlap(fullText, jdRespText);
    relevanceScore = Math.round(100 * (0.65 * skillOverlapScore + 0.35 * tokenOverlap));
    scoringMode = "keyword_fallback";
  }

  return {
    ...bullet,
    fullText,
    semanticScore,
    skillOverlapScore,
    relevanceScore: Math.max(0, Math.min(100, relevanceScore)),
    scoringMode,
    matchedSkills,
    autoSelected: false,
  };
}

export function rankAndHandPickBullets(
  experiences: ExperienceForScoring[],
  parsedJD: ParsedJD,
  jdVector: number[] | null,
  activeModelId: string,
  topK = 4,
  minRelevance = 18
): RankedExperience[] {
  return experiences.map((exp) => {
    const scored = exp.bullets
      .map((b) => scoreBulletAgainstJD(b, parsedJD, jdVector, activeModelId))
      .sort((a, b) => b.relevanceScore - a.relevanceScore);

    const marked = scored.map((b, idx) => ({
      ...b,
      autoSelected: idx < topK && (b.relevanceScore >= minRelevance || idx === 0 && b.relevanceScore >= 10),
    }));

    return {
      id: exp.id,
      type: exp.type,
      title: exp.title,
      organization: exp.organization,
      location: exp.location,
      startDate: exp.startDate,
      endDate: exp.endDate,
      isCurrent: exp.isCurrent,
      url: exp.url,
      bullets: marked,
    };
  });
}

/**
 * Reproducible ATS Match Score used identically for BOTH Baseline (Before) and Tailored (After):
 * 50% Required Skill Coverage + 20% Preferred Skill Coverage + 30% Semantic (or Keyword) Alignment.
 */
export function computeATSScore(
  resumeText: string,
  resumeSkills: string[],
  parsedJD: ParsedJD,
  options?: {
    resumeVector?: number[] | null;
    jdVector?: number[] | null;
  }
): ATSScoreResult {
  const lowerResume = resumeText.toLowerCase();
  const skillSet = new Set(normalizeSkillList(resumeSkills));

  const hasSkill = (rawSkill: string) => {
    const norm = normalizeSkill(rawSkill);
    return skillSet.has(norm) || lowerResume.includes(norm) || lowerResume.includes(rawSkill.toLowerCase());
  };

  const requiredMatched: string[] = [];
  const requiredMissing: string[] = [];
  for (const s of parsedJD.requiredSkills) {
    if (hasSkill(s)) requiredMatched.push(s);
    else requiredMissing.push(s);
  }

  const preferredMatched: string[] = [];
  const preferredMissing: string[] = [];
  for (const s of parsedJD.preferredSkills) {
    if (hasSkill(s)) preferredMatched.push(s);
    else preferredMissing.push(s);
  }

  const requiredCoverage =
    parsedJD.requiredSkills.length > 0
      ? requiredMatched.length / parsedJD.requiredSkills.length
      : 1;

  const preferredCoverage =
    parsedJD.preferredSkills.length > 0
      ? preferredMatched.length / parsedJD.preferredSkills.length
      : 1;

  let semanticOrKeyword: number;
  const cos =
    options?.resumeVector && options?.jdVector
      ? cosineSimilarity(options.resumeVector, options.jdVector)
      : null;

  if (cos !== null) {
    semanticOrKeyword = cos;
  } else {
    const jdSummary = `${parsedJD.responsibilities.join(" ")} ${parsedJD.keyActionVerbs.join(" ")} ${parsedJD.requiredSkills.join(" ")}`;
    semanticOrKeyword = computeTokenOverlap(resumeText, jdSummary);
  }

  const score = Math.round(
    100 * (0.5 * requiredCoverage + 0.2 * preferredCoverage + 0.3 * semanticOrKeyword)
  );

  return {
    score: Math.max(0, Math.min(100, score)),
    requiredMatched,
    requiredMissing,
    preferredMatched,
    preferredMissing,
    breakdown: {
      requiredCoverage: Math.round(requiredCoverage * 100),
      preferredCoverage: Math.round(preferredCoverage * 100),
      semanticOrKeyword: Math.round(semanticOrKeyword * 100),
    },
  };
}

/**
 * Post-rewrite anti-hallucination guard:
 * Flags any newly introduced numeric metrics or tech skills absent from the verified source bullet & vault.
 */
export function detectPotentialHallucinations(
  originalText: string,
  rewrittenText: string,
  userVaultSkills: string[]
): string[] {
  const warnings: string[] = [];

  // 1. Detect newly introduced numbers / percentages / multipliers
  const extractNumbers = (s: string) =>
    new Set((s.match(/\b\d+(?:[.,]\d+)?%?/g) || []).map((n) => n.replace(",", "")));
  const origNums = extractNumbers(originalText);
  const newNums = extractNumbers(rewrittenText);
  const inventedNums: string[] = [];
  for (const num of newNums) {
    if (!origNums.has(num)) inventedNums.push(num);
  }
  if (inventedNums.length > 0) {
    warnings.push(
      `Check metric(s): "${inventedNums.join('", "')}" not found in original bullet.`
    );
  }

  // 2. Detect newly introduced tech tools absent from original bullet and user's verified vault
  const allowedSkills = new Set(normalizeSkillList(userVaultSkills));
  const origLower = originalText.toLowerCase();
  const rewrittenLower = rewrittenText.toLowerCase();
  const unverifiedTools: string[] = [];

  for (const skill of KNOWN_TECH_SKILLS) {
    const lower = skill.toLowerCase();
    const re = new RegExp(`(^|[^a-z0-9])${lower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i");
    if (
      re.test(rewrittenLower) &&
      !re.test(origLower) &&
      !allowedSkills.has(normalizeSkill(skill))
    ) {
      unverifiedTools.push(skill);
    }
  }

  if (unverifiedTools.length > 0) {
    warnings.push(
      `Unverified skill(s) added: "${unverifiedTools.join('", "')}" not found in your vault.`
    );
  }

  return warnings;
}
