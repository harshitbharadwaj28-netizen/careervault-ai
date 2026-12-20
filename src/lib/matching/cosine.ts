/**
 * Computes cosine similarity between two numeric vectors, clamped to [0, 1].
 * Returns null if lengths mismatch or vectors are empty so callers can fall back safely.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number | null {
  if (!Array.isArray(vecA) || !Array.isArray(vecB)) return null;
  if (vecA.length === 0 || vecB.length === 0) return null;
  if (vecA.length !== vecB.length) return null;

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i];
    const b = vecB[i];
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }

  if (magA === 0 || magB === 0) return 0;
  const raw = dot / (Math.sqrt(magA) * Math.sqrt(magB));
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(1, raw));
}
