import {
  getActiveModelIdFromConfig,
  getRuntimeAIConfig,
  RuntimeAIConfig,
} from "@/lib/settings";

type FeatureExtractorFn = (
  text: string,
  options: { pooling: "mean"; normalize: boolean }
) => Promise<{ data: ArrayLike<number> }>;

let localPipelinePromise: Promise<FeatureExtractorFn> | null = null;
let loadedLocalModelName: string | null = null;

async function getLocalPipeline(modelName: string): Promise<FeatureExtractorFn> {
  if (localPipelinePromise && loadedLocalModelName === modelName) {
    return localPipelinePromise;
  }

  loadedLocalModelName = modelName;
  localPipelinePromise = (async () => {
    // Lazy dynamic import keeps Next.js/Vercel cloud builds light
    const transformers = await import("@huggingface/transformers");
    const extractor = await transformers.pipeline("feature-extraction", modelName);
    return extractor as unknown as FeatureExtractorFn;
  })();

  try {
    return await localPipelinePromise;
  } catch (err) {
    localPipelinePromise = null;
    loadedLocalModelName = null;
    throw err;
  }
}

function isValidVector(vec: unknown): vec is number[] {
  return (
    Array.isArray(vec) &&
    vec.length > 0 &&
    vec.every((n) => typeof n === "number" && Number.isFinite(n))
  );
}

async function generateCloudEmbedding(
  text: string,
  config: RuntimeAIConfig
): Promise<number[]> {
  if (!config.cloudEmbeddingApiKey) {
    throw new Error("Cloud embedding API key is not configured.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);

  try {
    if (config.cloudEmbeddingProvider === "huggingface") {
      const base = (
        config.cloudEmbeddingBaseUrl || "https://api-inference.huggingface.co/models"
      ).replace(/\/+$/, "");
      const model =
        config.cloudEmbeddingModel || "sentence-transformers/all-MiniLM-L6-v2";
      const res = await fetch(`${base}/${model}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.cloudEmbeddingApiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          inputs: text,
          options: { wait_for_model: true },
        }),
      });
      if (!res.ok) {
        throw new Error(`Hugging Face embedding HTTP ${res.status}`);
      }
      const data = await res.json();
      const vec = Array.isArray(data) && Array.isArray(data[0]) ? data[0] : data;
      if (!isValidVector(vec)) {
        throw new Error("Invalid embedding vector returned by Hugging Face.");
      }
      return vec;
    }

    if (config.cloudEmbeddingProvider === "gemini") {
      const model = config.cloudEmbeddingModel || "text-embedding-004";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${encodeURIComponent(
        config.cloudEmbeddingApiKey
      )}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: `models/${model}`,
          content: { parts: [{ text }] },
        }),
      });
      if (!res.ok) {
        throw new Error(`Gemini embedding HTTP ${res.status}`);
      }
      const data = (await res.json()) as { embedding?: { values?: number[] } };
      const vec = data.embedding?.values;
      if (!isValidVector(vec)) {
        throw new Error("Invalid embedding vector returned by Gemini.");
      }
      return vec;
    }

    // OpenAI-compatible /embeddings endpoint
    const base = (
      config.cloudEmbeddingBaseUrl || "https://openrouter.ai/api/v1"
    ).replace(/\/+$/, "");
    const res = await fetch(`${base}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.cloudEmbeddingApiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.cloudEmbeddingModel,
        input: text,
      }),
    });
    if (!res.ok) {
      throw new Error(`Cloud embedding HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      data?: Array<{ embedding?: number[] }>;
    };
    const vec = data.data?.[0]?.embedding;
    if (!isValidVector(vec)) {
      throw new Error("Invalid embedding vector returned by endpoint.");
    }
    return vec;
  } finally {
    clearTimeout(timer);
  }
}

export async function getActiveEmbeddingModelId(): Promise<string> {
  const config = await getRuntimeAIConfig();
  return getActiveModelIdFromConfig(config);
}

export async function generateEmbedding(
  text: string,
  options?: { throwOnError?: boolean; configOverride?: Partial<RuntimeAIConfig> }
): Promise<{ vector: number[]; modelId: string; latencyMs: number } | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const baseConfig = await getRuntimeAIConfig();
  const config: RuntimeAIConfig = {
    ...baseConfig,
    ...(options?.configOverride || {}),
  };

  if (config.embeddingMode === "disabled") {
    return null;
  }

  const modelId = getActiveModelIdFromConfig(config);
  const start = Date.now();

  try {
    if (config.embeddingMode === "local") {
      const extractor = await getLocalPipeline(config.localEmbeddingModel);
      const output = await extractor(trimmed, {
        pooling: "mean",
        normalize: true,
      });
      const vector = Array.from(output.data);
      if (!isValidVector(vector)) {
        throw new Error("Local embedding model returned invalid vector.");
      }
      return { vector, modelId, latencyMs: Date.now() - start };
    }

    const vector = await generateCloudEmbedding(trimmed, config);
    return { vector, modelId, latencyMs: Date.now() - start };
  } catch (err) {
    console.warn(`[embeddings] Failed (${modelId}):`, err instanceof Error ? err.message : err);
    if (options?.throwOnError) {
      throw err;
    }
    return null;
  }
}
