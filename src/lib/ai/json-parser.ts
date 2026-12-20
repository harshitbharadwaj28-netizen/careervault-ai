export function extractJsonFromLlmText(rawText: string): unknown {
  const trimmed = rawText.trim();

  // Direct parse first
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if present (common on free models)
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch {
      // Fall through to brace extraction
    }
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const candidate = trimmed.slice(firstBrace, lastBrace + 1);
    return JSON.parse(candidate);
  }

  throw new Error("No valid JSON object found in model response.");
}
