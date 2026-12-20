import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto";
import { UpdateAISettingsInput } from "@/lib/validators/settings";

export interface RuntimeAIConfig {
  llmProvider: "openrouter" | "openai_compatible";
  llmBaseUrl: string;
  llmModel: string;
  llmApiKey: string;
  embeddingMode: "local" | "cloud" | "disabled";
  localEmbeddingModel: string;
  cloudEmbeddingProvider: "huggingface" | "openai_compatible" | "gemini";
  cloudEmbeddingBaseUrl: string;
  cloudEmbeddingModel: string;
  cloudEmbeddingApiKey: string;
  enableKeywordFallback: boolean;
}

export interface SanitizedAIConfig
  extends Omit<RuntimeAIConfig, "llmApiKey" | "cloudEmbeddingApiKey"> {
  hasLlmApiKey: boolean;
  llmApiKeyMasked: string;
  llmKeySource: "db" | "env" | "none";
  hasCloudEmbeddingApiKey: boolean;
  cloudEmbeddingApiKeyMasked: string;
  cloudKeySource: "db" | "env" | "none";
}

const KEYS = {
  llmProvider: "ai.llmProvider",
  llmBaseUrl: "ai.llmBaseUrl",
  llmModel: "ai.llmModel",
  llmApiKey: "ai.llmApiKey",
  embeddingMode: "ai.embeddingMode",
  localEmbeddingModel: "ai.localEmbeddingModel",
  cloudEmbeddingProvider: "ai.cloudEmbeddingProvider",
  cloudEmbeddingBaseUrl: "ai.cloudEmbeddingBaseUrl",
  cloudEmbeddingModel: "ai.cloudEmbeddingModel",
  cloudEmbeddingApiKey: "ai.cloudEmbeddingApiKey",
  enableKeywordFallback: "ai.enableKeywordFallback",
} as const;

export function getActiveModelIdFromConfig(config: RuntimeAIConfig): string {
  if (config.embeddingMode === "local") {
    return `local:${config.localEmbeddingModel}`;
  }
  if (config.embeddingMode === "cloud") {
    return `cloud:${config.cloudEmbeddingProvider}:${config.cloudEmbeddingModel}`;
  }
  return "disabled";
}

async function loadSettingMap(): Promise<Map<string, { value: string; isSecret: boolean }>> {
  const rows = await prisma.systemSetting.findMany();
  const map = new Map<string, { value: string; isSecret: boolean }>();
  for (const row of rows) {
    try {
      const value = row.isSecret
        ? decryptSecret(row.encryptedValue)
        : row.encryptedValue;
      map.set(row.key, { value, isSecret: row.isSecret });
    } catch (err) {
      console.error(`[settings] Failed to read setting ${row.key}`, err);
    }
  }
  return map;
}

export async function getRuntimeAIConfig(): Promise<RuntimeAIConfig> {
  const map = await loadSettingMap();
  const read = (k: string, fallback: string) => map.get(k)?.value ?? fallback;

  const llmProvider =
    read(KEYS.llmProvider, "openrouter") === "openai_compatible"
      ? "openai_compatible"
      : "openrouter";

  const rawEmbedMode = read(KEYS.embeddingMode, "local");
  const embeddingMode: RuntimeAIConfig["embeddingMode"] =
    rawEmbedMode === "cloud" || rawEmbedMode === "disabled"
      ? rawEmbedMode
      : "local";

  const rawCloudProvider = read(KEYS.cloudEmbeddingProvider, "huggingface");
  const cloudEmbeddingProvider: RuntimeAIConfig["cloudEmbeddingProvider"] =
    rawCloudProvider === "openai_compatible" || rawCloudProvider === "gemini"
      ? rawCloudProvider
      : "huggingface";

  return {
    llmProvider,
    llmBaseUrl: read(KEYS.llmBaseUrl, "https://openrouter.ai/api/v1"),
    llmModel: read(
      KEYS.llmModel,
      process.env.OPENROUTER_MODEL || "openrouter/free"
    ),
    llmApiKey: read(KEYS.llmApiKey, process.env.OPENROUTER_API_KEY || ""),
    embeddingMode,
    localEmbeddingModel: read(
      KEYS.localEmbeddingModel,
      "Xenova/all-MiniLM-L6-v2"
    ),
    cloudEmbeddingProvider,
    cloudEmbeddingBaseUrl: read(
      KEYS.cloudEmbeddingBaseUrl,
      "https://api-inference.huggingface.co/models"
    ),
    cloudEmbeddingModel: read(
      KEYS.cloudEmbeddingModel,
      "sentence-transformers/all-MiniLM-L6-v2"
    ),
    cloudEmbeddingApiKey: read(
      KEYS.cloudEmbeddingApiKey,
      process.env.CLOUD_EMBEDDING_API_KEY || ""
    ),
    enableKeywordFallback: read(KEYS.enableKeywordFallback, "true") !== "false",
  };
}

export async function getSanitizedAIConfig(): Promise<SanitizedAIConfig> {
  const map = await loadSettingMap();
  const runtime = await getRuntimeAIConfig();

  const dbLlmKey = map.get(KEYS.llmApiKey)?.value;
  const llmKeySource: SanitizedAIConfig["llmKeySource"] = dbLlmKey
    ? "db"
    : process.env.OPENROUTER_API_KEY
    ? "env"
    : "none";

  const dbCloudKey = map.get(KEYS.cloudEmbeddingApiKey)?.value;
  const cloudKeySource: SanitizedAIConfig["cloudKeySource"] = dbCloudKey
    ? "db"
    : process.env.CLOUD_EMBEDDING_API_KEY
    ? "env"
    : "none";

  return {
    llmProvider: runtime.llmProvider,
    llmBaseUrl: runtime.llmBaseUrl,
    llmModel: runtime.llmModel,
    hasLlmApiKey: runtime.llmApiKey.length > 0,
    llmApiKeyMasked: maskSecret(runtime.llmApiKey),
    llmKeySource,
    embeddingMode: runtime.embeddingMode,
    localEmbeddingModel: runtime.localEmbeddingModel,
    cloudEmbeddingProvider: runtime.cloudEmbeddingProvider,
    cloudEmbeddingBaseUrl: runtime.cloudEmbeddingBaseUrl,
    cloudEmbeddingModel: runtime.cloudEmbeddingModel,
    hasCloudEmbeddingApiKey: runtime.cloudEmbeddingApiKey.length > 0,
    cloudEmbeddingApiKeyMasked: maskSecret(runtime.cloudEmbeddingApiKey),
    cloudKeySource,
    enableKeywordFallback: runtime.enableKeywordFallback,
  };
}

async function upsertSetting(key: string, value: string, isSecret: boolean) {
  const stored = isSecret ? encryptSecret(value) : value;
  await prisma.systemSetting.upsert({
    where: { key },
    update: { encryptedValue: stored, isSecret },
    create: { key, encryptedValue: stored, isSecret },
  });
}

export async function saveAIConfig(input: UpdateAISettingsInput): Promise<SanitizedAIConfig> {
  await Promise.all([
    upsertSetting(KEYS.llmProvider, input.llmProvider, false),
    upsertSetting(KEYS.llmBaseUrl, input.llmBaseUrl, false),
    upsertSetting(KEYS.llmModel, input.llmModel, false),
    upsertSetting(KEYS.embeddingMode, input.embeddingMode, false),
    upsertSetting(KEYS.localEmbeddingModel, input.localEmbeddingModel, false),
    upsertSetting(KEYS.cloudEmbeddingProvider, input.cloudEmbeddingProvider, false),
    upsertSetting(KEYS.cloudEmbeddingBaseUrl, input.cloudEmbeddingBaseUrl || "", false),
    upsertSetting(KEYS.cloudEmbeddingModel, input.cloudEmbeddingModel || "", false),
    upsertSetting(
      KEYS.enableKeywordFallback,
      input.enableKeywordFallback ? "true" : "false",
      false
    ),
  ]);

  if (input.clearLlmApiKey) {
    await prisma.systemSetting.deleteMany({ where: { key: KEYS.llmApiKey } });
  } else if (input.llmApiKey && input.llmApiKey.trim().length > 0) {
    await upsertSetting(KEYS.llmApiKey, input.llmApiKey.trim(), true);
  }

  if (input.clearCloudEmbeddingApiKey) {
    await prisma.systemSetting.deleteMany({
      where: { key: KEYS.cloudEmbeddingApiKey },
    });
  } else if (
    input.cloudEmbeddingApiKey &&
    input.cloudEmbeddingApiKey.trim().length > 0
  ) {
    await upsertSetting(
      KEYS.cloudEmbeddingApiKey,
      input.cloudEmbeddingApiKey.trim(),
      true
    );
  }

  return getSanitizedAIConfig();
}
