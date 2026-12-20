const SKILL_ALIASES: Record<string, string> = {
  reactjs: "react",
  "react.js": "react",
  nextjs: "next.js",
  "next js": "next.js",
  nodejs: "node.js",
  "node js": "node.js",
  expressjs: "express",
  "express.js": "express",
  postgres: "postgresql",
  "pg sql": "postgresql",
  ts: "typescript",
  js: "javascript",
  py: "python",
  mongo: "mongodb",
  "tailwind": "tailwind css",
  tailwindcss: "tailwind css",
  "rest apis": "rest api",
  restful: "rest api",
  "restful apis": "rest api",
  "ci cd": "ci/cd",
  k8s: "kubernetes",
  aws: "aws",
  gcp: "google cloud",
  html5: "html",
  css3: "css",
};

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
  "have", "has", "had", "not", "but", "you", "your", "our", "will", "can",
  "able", "into", "across", "using", "used", "use", "work", "working", "team",
  "role", "strong", "experience", "years", "year", "good", "well", "build",
  "built", "building", "developing", "develop", "developer", "engineer",
  "engineering", "skills", "skill", "knowledge", "preferred", "required",
  "responsibilities", "qualifications", "about", "seeking", "looking", "plus",
  "bonus", "should", "would", "must", "ability", "including", "such", "other",
  "more", "than", "also", "all", "any", "per", "via", "within", "new",
]);

export function normalizeSkill(raw: string): string {
  const lowered = raw.trim().toLowerCase().replace(/\s+/g, " ");
  return SKILL_ALIASES[lowered] ?? lowered;
}

export function normalizeSkillList(skills: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of skills) {
    const norm = normalizeSkill(s);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    out.push(norm);
  }
  return out;
}

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.+#/\-\s]/g, " ")
    .split(/\s+/)
    .map((t) => normalizeSkill(t.replace(/^[.\-/]+|[.\-/]+$/g, "")))
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

export function computeTokenOverlap(textA: string, textB: string): number {
  const tokensB = new Set(tokenizeText(textB));
  if (tokensB.size === 0) return 0;
  const tokensA = new Set(tokenizeText(textA));
  let hits = 0;
  for (const t of tokensB) {
    if (tokensA.has(t)) hits += 1;
  }
  return Math.min(1, hits / tokensB.size);
}
