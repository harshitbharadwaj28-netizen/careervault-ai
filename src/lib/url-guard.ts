export function validateExternalApiUrl(
  rawUrl: string,
  allowLocalInDev = process.env.NODE_ENV !== "production"
): { valid: boolean; reason?: string; normalized?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: "Invalid URL format." };
  }

  const hostname = parsed.hostname.toLowerCase();
  const isLocalHost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1";

  if (isLocalHost && allowLocalInDev && (parsed.protocol === "http:" || parsed.protocol === "https:")) {
    return { valid: true, normalized: parsed.toString().replace(/\/+$/, "") };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, reason: "API base URL must use HTTPS." };
  }

  const blockedPatterns = [
    /^localhost$/i,
    /^127\./,
    /^10\./,
    /^192\.168\./,
    /^169\.254\./,
    /^172\.(1[6-9]|2\d|3[0-1])\./,
    /^0\.0\.0\.0$/,
    /^\[?::1\]?$/,
  ];

  if (blockedPatterns.some((re) => re.test(hostname))) {
    return {
      valid: false,
      reason: "Private or loopback hostnames are blocked for security.",
    };
  }

  return { valid: true, normalized: parsed.toString().replace(/\/+$/, "") };
}
