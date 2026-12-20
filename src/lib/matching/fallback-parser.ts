import { normalizeSkill } from "@/lib/matching/skill-normalizer";

export interface ParsedJD {
  requiredSkills: string[];
  preferredSkills: string[];
  softSkills: string[];
  responsibilities: string[];
  seniority: string;
  keyActionVerbs: string[];
}

export const KNOWN_TECH_SKILLS = [
  "React", "Next.js", "TypeScript", "JavaScript", "Node.js", "Express",
  "PostgreSQL", "SQL", "MySQL", "MongoDB", "Redis", "Prisma", "GraphQL",
  "REST API", "Tailwind CSS", "HTML", "CSS", "Python", "Django", "Flask",
  "FastAPI", "Java", "Spring Boot", "C++", "C#", ".NET", "Go", "Docker",
  "Kubernetes", "AWS", "Azure", "Google Cloud", "Git", "GitHub Actions",
  "CI/CD", "Vercel", "Linux", "Testing", "Vitest", "Jest", "Playwright",
  "Cypress", "QA", "Data Analysis", "Pandas", "Power BI", "Tableau", "Excel",
  "JWT", "OAuth", "Security", "Accessibility", "UI/UX", "Figma", "Canva",
  "Graphic Design", "Performance", "Microservices", "System Design",
  "Agile", "Scrum", "Webpack", "Vite", "Supabase", "Neon", "Firebase",
  "Pandas", "Machine Learning", "NLP", "Embeddings",
];

const KNOWN_SOFT_SKILLS = [
  "Communication", "Leadership", "Collaboration", "Mentoring",
  "Problem Solving", "Teamwork", "Ownership", "Time Management",
  "Adaptability", "Critical Thinking", "Presentation",
];

const ACTION_VERBS = [
  "build", "design", "architect", "optimize", "implement", "develop",
  "deploy", "lead", "collaborate", "maintain", "test", "automate",
  "analyze", "scale", "improve", "deliver", "mentor", "document",
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function extractJDFallback(rawJD: string): ParsedJD {
  const lower = rawJD.toLowerCase();

  // Split loosely into preferred/bonus section vs main required section
  const prefIndex = lower.search(
    /(preferred|nice to have|bonus|good to have|plus qualifications)/i
  );
  const reqSection = prefIndex >= 0 ? rawJD.slice(0, prefIndex) : rawJD;
  const prefSection = prefIndex >= 0 ? rawJD.slice(prefIndex) : "";

  const requiredSet = new Map<string, string>();
  const preferredSet = new Map<string, string>();

  for (const skill of KNOWN_TECH_SKILLS) {
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegex(skill.toLowerCase())}([^a-z0-9]|$)`, "i");
    const norm = normalizeSkill(skill);
    if (pattern.test(reqSection)) {
      if (!requiredSet.has(norm)) requiredSet.set(norm, skill);
    } else if (prefSection && pattern.test(prefSection)) {
      if (!preferredSet.has(norm)) preferredSet.set(norm, skill);
    }
  }

  const softSkills = KNOWN_SOFT_SKILLS.filter((s) =>
    lower.includes(s.toLowerCase())
  );

  const keyActionVerbs = ACTION_VERBS.filter((v) =>
    new RegExp(`\\b${v}\\w*\\b`, "i").test(rawJD)
  );

  const responsibilities = rawJD
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-•*\d.)\s]+/, "").trim())
    .filter((l) => l.length >= 25 && l.length <= 220)
    .slice(0, 6);

  let seniority = "Entry-Level / Junior";
  if (/\bintern(ship)?\b/i.test(rawJD)) seniority = "Intern";
  else if (/\bsenior|lead|staff|principal\b/i.test(rawJD)) seniority = "Senior / Lead";
  else if (/\bmid[-\s]?level|2\+\s*years|3\+\s*years\b/i.test(rawJD)) seniority = "Mid-Level";

  return {
    requiredSkills: Array.from(requiredSet.values()),
    preferredSkills: Array.from(preferredSet.values()),
    softSkills,
    responsibilities,
    seniority,
    keyActionVerbs,
  };
}
