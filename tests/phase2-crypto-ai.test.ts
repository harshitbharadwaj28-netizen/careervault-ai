import { describe, it, expect, beforeAll } from "vitest";
import { z } from "zod";
import { encryptSecret, decryptSecret, maskSecret } from "@/lib/crypto";
import { validateExternalApiUrl } from "@/lib/url-guard";
import { extractJsonFromLlmText } from "@/lib/ai/json-parser";

beforeAll(() => {
  process.env.SETTINGS_ENCRYPTION_KEY =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
});

describe("Phase 2 Crypto, SSRF Guard & JSON Parser", () => {
  it("encrypts and decrypts secrets with unique random IVs and detects tampering", () => {
    const plain = "sk-or-v1-super-secret-token-9988";
    const c1 = encryptSecret(plain);
    const c2 = encryptSecret(plain);

    expect(c1).not.toBe(plain);
    expect(c1).not.toBe(c2);
    expect(decryptSecret(c1)).toBe(plain);
    expect(decryptSecret(c2)).toBe(plain);

    const parts = c1.split(":");
    const tampered = `${parts[0]}:${parts[1]}:00${parts[2].slice(2)}`;
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it("masks secrets cleanly without exposing plaintext", () => {
    expect(maskSecret("sk-or-v1-abcdef1234567890")).toBe("sk-or-••••7890");
    expect(maskSecret("short")).toBe("••••••••");
    expect(maskSecret("")).toBe("");
  });

  it("blocks private IPs and non-HTTPS URLs in production mode", () => {
    expect(
      validateExternalApiUrl("https://openrouter.ai/api/v1", false).valid
    ).toBe(true);
    expect(
      validateExternalApiUrl("http://openrouter.ai/api/v1", false).valid
    ).toBe(false);
    expect(
      validateExternalApiUrl("https://169.254.169.254/latest/meta-data", false)
        .valid
    ).toBe(false);
    expect(
      validateExternalApiUrl("https://10.0.0.5/v1", false).valid
    ).toBe(false);
  });

  it("extracts JSON from markdown fences and prose safely", () => {
    const schema = z.object({ ok: z.boolean(), count: z.number() });
    const raw = `Sure! Here is the result:\n\`\`\`json\n{"ok": true, "count": 3}\n\`\`\``;
    const parsed = extractJsonFromLlmText(raw);
    expect(schema.parse(parsed)).toEqual({ ok: true, count: 3 });

    expect(() => extractJsonFromLlmText("no json here")).toThrow();
  });
});
