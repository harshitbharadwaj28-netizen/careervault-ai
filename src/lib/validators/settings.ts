import { z } from "zod";

export const LlmProviderSchema = z.enum(["openrouter", "openai_compatible"]);
export const EmbeddingModeSchema = z.enum(["local", "cloud", "disabled"]);
export const CloudEmbeddingProviderSchema = z.enum([
  "huggingface",
  "openai_compatible",
  "gemini",
]);

export const UpdateAISettingsSchema = z.object({
  llmProvider: LlmProviderSchema,
  llmBaseUrl: z.string().trim().min(1).max(300),
  llmModel: z.string().trim().min(1).max(160),
  llmApiKey: z.string().max(500).optional(),
  clearLlmApiKey: z.boolean().optional(),

  embeddingMode: EmbeddingModeSchema,
  localEmbeddingModel: z.string().trim().min(1).max(160),

  cloudEmbeddingProvider: CloudEmbeddingProviderSchema,
  cloudEmbeddingBaseUrl: z.string().trim().max(300).optional().default(""),
  cloudEmbeddingModel: z.string().trim().max(160).optional().default(""),
  cloudEmbeddingApiKey: z.string().max(500).optional(),
  clearCloudEmbeddingApiKey: z.boolean().optional(),

  enableKeywordFallback: z.boolean().default(true),
});

export type UpdateAISettingsInput = z.infer<typeof UpdateAISettingsSchema>;
