import { MissingEnvError, optionalEnv } from "@mindkid/config";
import { ModerationBlockedError } from "@mindkid/errors/content";
import { moderateText } from "@mindkid/moderation";
import {
  AI_SUGGESTION_LABEL,
  DEFAULT_COMPLETION_MODEL,
  DEFAULT_EMBEDDING_MODEL,
} from "@mindkid/shared";
import { assertNoEgressViolation } from "./ai-egress-guard.ts";

export interface CompletionOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  promptVersion?: string;
  timeoutMs?: number;
}

export interface CompletionResult {
  text: string;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsdMicros: number;
  latencyMs: number;
  model: string;
}

export interface HttpAiAdapterConfig {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}

interface HttpCompletionResponsePayload {
  choices?: Array<{
    message?: { content?: string };
    text?: string;
  }>;
  content?: Array<{ type?: string; text?: string }>;
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  text?: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    input_tokens?: number;
    output_tokens?: number;
  };
  model?: string;
}

interface HttpEmbeddingResponsePayload {
  data?: Array<{ embedding?: number[] }>;
  embedding?: { values?: number[] };
}

export const DEFAULT_AI_BASE_URL = "https://api.openai.com/v1";
export const DEFAULT_AI_TIMEOUT_MS = 10_000;

const TRAILING_SLASH_REGEX = /\/+$/;
export const CANARY_PREFIX_REGEX = /canary-/i;
export const CANARY_BRACKET_REGEX = /\[CANARY_/i;
const EMAIL_REDACT_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gi;
const PHONE_REDACT_REGEX =
  /(?<!\w)(?:\(\+?84\)|\+84|0)(?:[\s.-]?\d){8,10}(?!\w)/g;
const UUID_REDACT_REGEX =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const BIRTH_YEAR_REDACT_REGEX =
  /(?<=^|[^\p{L}\d_])(?:ngày\s+sinh|sinh\s+ngày|sinh\s+năm|năm\s+sinh|dob|birthdate|birth_year|date_of_birth|sn)\s*[:=]?\s*(?:\d{1,2}[/-]\d{1,2}[/-](?:19|20)?\d{2}|(?:19|20)\d{2})(?=$|[^\p{L}\d_])/giu;
const FULL_DATE_REDACT_REGEX =
  /(?<!\d)(?:(?:0?[1-9]|[12]\d|3[01])[/-](?:0?[1-9]|1[0-2])[/-](?:19|20)\d{2}|(?:19|20)\d{2}[/-](?:0?[1-9]|1[0-2])[/-](?:0?[1-9]|[12]\d|3[01]))(?!\d)/g;
const SENSITIVE_KEY_VALUE_REDACT_REGEX =
  /\b(child_uuid|childUuid|child_id|childId|child_name|childName|display_name|displayName|user_id|userId|email|phone|phone_number|phoneNumber|date_of_birth|dateOfBirth|full_name|fullName|parent_name|parentName|address|school)\s*[:=]\s*(?:"[^"]*"|'[^']*'|\[REDACTED_[A-Z_]+\]|[^\s,;)\]}]+(?:[ \t]+(?!(?:và|hoặc|liên\s+hệ|cho|để|giúp)\b|[a-zA-Z_]+\s*[:=])[^\s,;)\]}]+)*)/gi;
const VIETNAMESE_CHILD_NAME_REGEX =
  /(?<=^|[^\p{L}\d_])([Bb][eéEÉ]|[Cc][Hh][aáAÁ][uU]|[Ee][Mm]|[Cc][Oo][Nn]|[Tt][Rr][eẻEẺ]|[Tt][eêEÊ][Nn][ \t]+[Ll][aàAÀ])[ \t]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:[ \t]+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)*)/gu;

const MEDICAL_DIAGNOSIS_PATTERNS = [
  /\bchẩn đoán\b/i,
  /\btự kỷ\b/i,
  /\badhd\b/i,
  /\bchậm phát triển\b/i,
  /\brối loạn\b/i,
  /\bkhuyết tật\b/i,
  /\by khoa\b/i,
  /\bbệnh lý\b/i,
];

export function hasMedicalDiagnosisTerm(text: string): boolean {
  return MEDICAL_DIAGNOSIS_PATTERNS.some((pattern) => pattern.test(text));
}

export function stripChildPii(text: string): string {
  return text
    .replace(EMAIL_REDACT_REGEX, "[REDACTED_EMAIL]")
    .replace(PHONE_REDACT_REGEX, "[REDACTED_PHONE]")
    .replace(UUID_REDACT_REGEX, "[REDACTED_UUID]")
    .replace(BIRTH_YEAR_REDACT_REGEX, "[REDACTED_DOB]")
    .replace(FULL_DATE_REDACT_REGEX, "[REDACTED_DOB]")
    .replace(SENSITIVE_KEY_VALUE_REDACT_REGEX, "[REDACTED_PII]")
    .replace(VIETNAMESE_CHILD_NAME_REGEX, "$1 [REDACTED_NAME]");
}

export function ensureSuggestionLabel(text: string): string {
  const trimmed = text.trim();
  if (trimmed.toLowerCase().startsWith(AI_SUGGESTION_LABEL.toLowerCase())) {
    return trimmed;
  }
  return `${AI_SUGGESTION_LABEL}: ${trimmed}`;
}

export function assertProductionAiProviderConfigured(
  nodeEnv = process.env.NODE_ENV,
  apiKey = optionalEnv("AI_PROVIDER_API_KEY")
): void {
  if (
    nodeEnv === "production" &&
    (apiKey === undefined || apiKey.trim().length === 0)
  ) {
    throw new MissingEnvError(
      "AI_PROVIDER_API_KEY",
      "Production AI provider requires AI_PROVIDER_API_KEY; deterministic mock fallback is forbidden in production (BR-TST-03)."
    );
  }
}

let configuredHttpAdapter: HttpAiAdapterConfig | null = null;

export function setConfiguredHttpAdapter(
  config: HttpAiAdapterConfig | null
): void {
  configuredHttpAdapter = config;
}

export function shouldUseHttpAdapter(overrides?: HttpAiAdapterConfig): boolean {
  if (overrides !== undefined || configuredHttpAdapter !== null) {
    return true;
  }
  const nodeEnv = process.env.NODE_ENV;
  const envApiKey = optionalEnv("AI_PROVIDER_API_KEY");
  if (nodeEnv === "production") {
    assertProductionAiProviderConfigured(nodeEnv, envApiKey);
    return true;
  }
  if (nodeEnv === "test") {
    return false;
  }
  return Boolean(envApiKey && envApiKey.trim().length > 0);
}

function resolveHttpConfig(overrides?: HttpAiAdapterConfig): {
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
  fetchFn: typeof fetch;
} {
  const merged = {
    ...configuredHttpAdapter,
    ...overrides,
  };
  const apiKey = merged.apiKey ?? optionalEnv("AI_PROVIDER_API_KEY") ?? "";
  if (apiKey.trim().length === 0) {
    throw new MissingEnvError(
      "AI_PROVIDER_API_KEY",
      "HTTP AI adapter requires a non-empty AI_PROVIDER_API_KEY."
    );
  }
  const rawBaseUrl =
    merged.baseUrl ??
    optionalEnv("AI_PROVIDER_BASE_URL") ??
    DEFAULT_AI_BASE_URL;
  return {
    apiKey,
    baseUrl: rawBaseUrl.replace(TRAILING_SLASH_REGEX, ""),
    timeoutMs: merged.timeoutMs ?? DEFAULT_AI_TIMEOUT_MS,
    fetchFn: merged.fetchFn ?? globalThis.fetch,
  };
}

function extractTextFromCompletionPayload(
  payload: HttpCompletionResponsePayload
): string {
  const openAiText =
    payload.choices?.[0]?.message?.content ?? payload.choices?.[0]?.text;
  if (typeof openAiText === "string" && openAiText.trim().length > 0) {
    return openAiText.trim();
  }

  const anthropicText = payload.content?.[0]?.text;
  if (typeof anthropicText === "string" && anthropicText.trim().length > 0) {
    return anthropicText.trim();
  }

  const geminiText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof geminiText === "string" && geminiText.trim().length > 0) {
    return geminiText.trim();
  }

  if (typeof payload.text === "string" && payload.text.trim().length > 0) {
    return payload.text.trim();
  }

  throw new Error("AI HTTP provider returned an empty or unrecognized payload");
}

function resolveCompletionEndpoint(baseUrl: string): string {
  if (
    baseUrl.endsWith("/chat/completions") ||
    baseUrl.endsWith("/messages") ||
    baseUrl.includes(":generateContent")
  ) {
    return baseUrl;
  }
  return `${baseUrl}/chat/completions`;
}

function resolveEmbeddingEndpoint(baseUrl: string): string {
  if (baseUrl.endsWith("/embeddings") || baseUrl.includes(":embedContent")) {
    return baseUrl;
  }
  return `${baseUrl}/embeddings`;
}

export async function callHttpLlmCompletion(
  prompt: string,
  options?: CompletionOptions,
  configOverrides?: HttpAiAdapterConfig
): Promise<CompletionResult> {
  if (CANARY_PREFIX_REGEX.test(prompt) || CANARY_BRACKET_REGEX.test(prompt)) {
    assertNoEgressViolation(prompt, "http_completion_prompt");
  }

  const sanitizedPrompt = stripChildPii(prompt);
  assertNoEgressViolation(sanitizedPrompt, "http_completion_prompt");

  const inputModeration = moderateText(sanitizedPrompt);
  if (!inputModeration.passed || hasMedicalDiagnosisTerm(sanitizedPrompt)) {
    throw new ModerationBlockedError(
      "Nội dung đầu vào gửi tới trợ lý AI không qua được bộ lọc kiểm duyệt an toàn."
    );
  }

  const { apiKey, baseUrl, timeoutMs, fetchFn } = resolveHttpConfig({
    ...configOverrides,
    ...(options?.timeoutMs === undefined
      ? {}
      : { timeoutMs: options.timeoutMs }),
  });

  const model = options?.model ?? DEFAULT_COMPLETION_MODEL;
  const endpoint = resolveCompletionEndpoint(baseUrl);
  const startTime = Date.now();

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(
      new Error(`AI HTTP request timed out after ${timeoutMs}ms`)
    );
  }, timeoutMs);

  let response: Response;
  try {
    response = await fetchFn(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "Bạn là trợ lý sư phạm mầm non MindKid. Mọi câu trả lời bắt đầu bằng nhãn 'Gợi ý'. Tuyệt đối không đưa kết luận y khoa hay chẩn đoán phát triển (BR-AIA-03, BR-AIA-04).",
          },
          {
            role: "user",
            content: sanitizedPrompt,
          },
        ],
        max_tokens: options?.maxTokens ?? 512,
        temperature: options?.temperature ?? 0.3,
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`AI HTTP provider failed with status ${response.status}`);
  }

  const payload: HttpCompletionResponsePayload = await response.json();
  const rawOutputText = extractTextFromCompletionPayload(payload);

  const outputModeration = moderateText(rawOutputText);
  if (!outputModeration.passed || hasMedicalDiagnosisTerm(rawOutputText)) {
    throw new ModerationBlockedError(
      "Nội dung từ trợ lý AI không qua được bộ lọc kiểm duyệt an toàn (BR-AIA-04, BR-AIA-09)."
    );
  }

  const labeledText = ensureSuggestionLabel(rawOutputText);
  const promptTokens =
    payload.usage?.prompt_tokens ??
    payload.usage?.input_tokens ??
    Math.max(1, Math.ceil(sanitizedPrompt.length / 4));
  const completionTokens =
    payload.usage?.completion_tokens ??
    payload.usage?.output_tokens ??
    Math.max(1, Math.ceil(labeledText.length / 4));
  const estimatedCostUsdMicros = Math.ceil(
    (promptTokens * 3 + completionTokens * 15) / 1000
  );

  return {
    text: labeledText,
    promptTokens,
    completionTokens,
    estimatedCostUsdMicros,
    latencyMs: Math.max(1, Date.now() - startTime),
    model: payload.model ?? model,
  };
}

export async function callHttpEmbedding(
  text: string,
  model = DEFAULT_EMBEDDING_MODEL,
  configOverrides?: HttpAiAdapterConfig
): Promise<number[]> {
  if (CANARY_PREFIX_REGEX.test(text) || CANARY_BRACKET_REGEX.test(text)) {
    assertNoEgressViolation(text, "http_embedding_input");
  }

  const sanitizedText = stripChildPii(text);
  assertNoEgressViolation(sanitizedText, "http_embedding_input");

  const { apiKey, baseUrl, timeoutMs, fetchFn } =
    resolveHttpConfig(configOverrides);
  const endpoint = resolveEmbeddingEndpoint(baseUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(
      new Error(`AI embedding HTTP request timed out after ${timeoutMs}ms`)
    );
  }, timeoutMs);

  let response: Response;
  try {
    response = await fetchFn(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        model,
        input: sanitizedText,
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(
      `AI embedding HTTP provider failed with status ${response.status}`
    );
  }

  const payload: HttpEmbeddingResponsePayload = await response.json();
  const vector =
    payload.data?.[0]?.embedding ?? payload.embedding?.values ?? null;
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new Error("AI embedding HTTP provider returned an invalid vector");
  }

  return vector;
}
