/**
 * Shared AI provider helper supporting:
 * 1. User-supplied BYOK key via `x-ai-api-key` header (Groq `gsk_*` or Cerebras `csk-*`)
 * 2. Server-side fallback via `GROQ_API_KEY` (default) or `CEREBRAS_API_KEY`
 */

export const AI_KEY_STORAGE = "focura.ai_api_key";
export const AI_MODEL_STORAGE = "focura.ai_model";

export interface ResolvedAiConfig {
  provider: "groq" | "cerebras";
  endpoint: string;
  apiKey: string;
  model: string;
  isByok: boolean;
}

export function resolveAiConfig(req: Request): ResolvedAiConfig | null {
  const byokKey = req.headers.get("x-ai-api-key")?.trim() || "";
  const byokModel = req.headers.get("x-ai-model")?.trim() || "";

  const apiKey =
    byokKey ||
    process.env.GROQ_API_KEY?.trim() ||
    process.env.CEREBRAS_API_KEY?.trim() ||
    "";

  if (!apiKey) return null;

  const isCerebras =
    apiKey.startsWith("csk-") ||
    (!byokKey && !process.env.GROQ_API_KEY && Boolean(process.env.CEREBRAS_API_KEY));

  if (isCerebras) {
    return {
      provider: "cerebras",
      endpoint: "https://api.cerebras.ai/v1/chat/completions",
      apiKey,
      model: byokModel || process.env.CEREBRAS_MODEL || "qwen-3.8-27b",
      isByok: Boolean(byokKey),
    };
  }

  return {
    provider: "groq",
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    apiKey,
    model: byokModel || process.env.GROQ_MODEL || process.env.AI_MODEL || "qwen/qwen3.8-27b",
    isByok: Boolean(byokKey),
  };
}

/**
 * Browser helper: returns optional BYOK headers saved in localStorage.
 * Keys never leave the client except directly to the API request header.
 */
export function getClientAiHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const headers: Record<string, string> = {};
  const key = localStorage.getItem(AI_KEY_STORAGE)?.trim();
  const model = localStorage.getItem(AI_MODEL_STORAGE)?.trim();
  if (key) headers["x-ai-api-key"] = key;
  if (model) headers["x-ai-model"] = model;
  return headers;
}
