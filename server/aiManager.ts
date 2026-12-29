import crypto from 'crypto';
import type { GoogleGenAI } from '@google/genai';

export interface ManagedGeminiRequest {
  model?: string;
  fallbackModel?: string;
  system_instruction?: string;
  input: string;
  thinkingLevel?: 'low' | 'medium' | 'high';
  maxOutputChars?: number;
  timeoutMs?: number;
  retries?: number;
  cacheTtlMs?: number;
  cacheKey?: string;
  tag?: string;
}

export interface ManagedGeminiResult {
  outputText: string;
  modelUsed: string;
  cached: boolean;
  deduped: boolean;
  durationMs: number;
  inputTokensEst: number;
  outputTokensEst: number;
}

interface CacheEntry {
  expiresAt: number;
  outputText: string;
  modelUsed: string;
}

const DEFAULT_MODEL = process.env.GEMINI_PRIMARY_MODEL || 'gemini-helium';
const DEFAULT_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-helium';
const DEFAULT_TIMEOUT_MS = 14000;
const DEFAULT_RETRIES = 2;
const MAX_CACHE_ENTRIES = 150;
const MAX_CONCURRENCY = 4;

// Approximate conservative blended cost estimate per 1K tokens (USD) for internal quota tracking
const EST_INPUT_COST_PER_1K = 0.0001;
const EST_OUTPUT_COST_PER_1K = 0.0004;

const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<ManagedGeminiResult>>();

let activeCount = 0;
const waitQueue: Array<() => void> = [];

const usageStats = {
  totalRequests: 0,
  liveCalls: 0,
  cacheHits: 0,
  dedupedHits: 0,
  failures: 0,
  retriesTotal: 0,
  inputTokensEst: 0,
  outputTokensEst: 0,
  totalDurationMs: 0,
  lastModel: DEFAULT_MODEL,
  lastError: null as string | null,
  byTag: {} as Record<string, { calls: number; failures: number; cacheHits: number; tokensEst: number }>,
};

function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

function makeCacheKey(req: ManagedGeminiRequest): string {
  if (req.cacheKey) return req.cacheKey;
  const hash = crypto
    .createHash('sha256')
    .update(`${req.model || DEFAULT_MODEL}|${req.system_instruction || ''}|${req.input}`)
    .digest('hex')
    .slice(0, 24);
  return `${req.tag || 'gen'}:${hash}`;
}

function setCached(key: string, outputText: string, modelUsed: string, ttlMs: number) {
  if (ttlMs <= 0 || !outputText) return;
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { expiresAt: Date.now() + ttlMs, outputText, modelUsed });
}

function recordTag(tag: string, delta: { calls?: number; failures?: number; cacheHits?: number; tokensEst?: number }) {
  const cur = usageStats.byTag[tag] || { calls: 0, failures: 0, cacheHits: 0, tokensEst: 0 };
  cur.calls += delta.calls || 0;
  cur.failures += delta.failures || 0;
  cur.cacheHits += delta.cacheHits || 0;
  cur.tokensEst += delta.tokensEst || 0;
  usageStats.byTag[tag] = cur;
}

async function acquireSlot(): Promise<void> {
  if (activeCount < MAX_CONCURRENCY) {
    activeCount += 1;
    return;
  }
  await new Promise<void>((resolve) => {
    waitQueue.push(() => {
      activeCount += 1;
      resolve();
    });
  });
}

function releaseSlot(): void {
  activeCount = Math.max(0, activeCount - 1);
  const next = waitQueue.shift();
  if (next) next();
}

function isRetryableError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err || '').toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('rate') ||
    msg.includes('quota') ||
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('500') ||
    msg.includes('unavailable') ||
    msg.includes('timeout') ||
    msg.includes('econnreset')
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`Gemini request timeout after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function runManagedGeminiInteraction(
  ai: GoogleGenAI | null,
  req: ManagedGeminiRequest
): Promise<ManagedGeminiResult> {
  if (!ai) {
    throw new Error('Gemini API is not configured.');
  }

  const tag = req.tag || 'general';
  const primaryModel = req.model || DEFAULT_MODEL;
  const fallbackModel = req.fallbackModel || DEFAULT_FALLBACK_MODEL;
  const timeoutMs = req.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = Math.max(0, Math.min(3, req.retries ?? DEFAULT_RETRIES));
  const cacheTtlMs = req.cacheTtlMs ?? 0;
  const key = makeCacheKey(req);

  usageStats.totalRequests += 1;

  // 1. Check response cache
  if (cacheTtlMs > 0) {
    const hit = responseCache.get(key);
    if (hit && hit.expiresAt > Date.now()) {
      usageStats.cacheHits += 1;
      recordTag(tag, { cacheHits: 1 });
      return {
        outputText: hit.outputText,
        modelUsed: hit.modelUsed,
        cached: true,
        deduped: false,
        durationMs: 0,
        inputTokensEst: 0,
        outputTokensEst: 0,
      };
    }
    if (hit) responseCache.delete(key);
  }

  // 2. Deduplicate identical in-flight requests
  const existing = inFlightRequests.get(key);
  if (existing) {
    usageStats.dedupedHits += 1;
    const result = await existing;
    return { ...result, deduped: true };
  }

  // 3. Execute with concurrency queue, timeout, exponential backoff retry, and fallback model
  const task = (async (): Promise<ManagedGeminiResult> => {
    await acquireSlot();
    const startMs = Date.now();
    const inputTokensEst = estimateTokens(`${req.system_instruction || ''}\n${req.input}`);
    let lastErr: unknown;

    try {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const modelUsed = attempt === maxRetries && fallbackModel ? fallbackModel : primaryModel;
        try {
          const interaction = await withTimeout(
            ai.interactions.create({
              model: modelUsed,
              ...(req.system_instruction ? { system_instruction: req.system_instruction } : {}),
              input: req.input,
              generation_config: { thinking_level: req.thinkingLevel || 'low' },
              store: false,
            }),
            timeoutMs
          );
          let outputText = (interaction.output_text || '').trim();
          if (req.maxOutputChars && outputText.length > req.maxOutputChars) {
            outputText = `${outputText.slice(0, req.maxOutputChars).trim()}…`;
          }
          const durationMs = Date.now() - startMs;
          const outputTokensEst = estimateTokens(outputText);

          usageStats.liveCalls += 1;
          usageStats.inputTokensEst += inputTokensEst;
          usageStats.outputTokensEst += outputTokensEst;
          usageStats.totalDurationMs += durationMs;
          usageStats.lastModel = modelUsed;
          recordTag(tag, { calls: 1, tokensEst: inputTokensEst + outputTokensEst });

          if (cacheTtlMs > 0) {
            setCached(key, outputText, modelUsed, cacheTtlMs);
          }

          return {
            outputText,
            modelUsed,
            cached: false,
            deduped: false,
            durationMs,
            inputTokensEst,
            outputTokensEst,
          };
        } catch (err) {
          lastErr = err;
          if (attempt < maxRetries && isRetryableError(err)) {
            usageStats.retriesTotal += 1;
            const backoffMs = Math.min(2400, 350 * Math.pow(2, attempt)) + Math.floor(Math.random() * 120);
            await new Promise((r) => setTimeout(r, backoffMs));
            continue;
          }
          break;
        }
      }

      usageStats.failures += 1;
      usageStats.lastError = lastErr instanceof Error ? lastErr.message.slice(0, 160) : 'Unknown AI error';
      recordTag(tag, { failures: 1 });
      throw lastErr instanceof Error ? lastErr : new Error('Gemini request failed.');
    } finally {
      releaseSlot();
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, task);
  return task;
}

export function getAiUsageSnapshot() {
  const estCostUsd =
    (usageStats.inputTokensEst / 1000) * EST_INPUT_COST_PER_1K +
    (usageStats.outputTokensEst / 1000) * EST_OUTPUT_COST_PER_1K;
  const avgDurationMs = usageStats.liveCalls
    ? Math.round(usageStats.totalDurationMs / usageStats.liveCalls)
    : 0;
  return {
    configured: Boolean(process.env.GEMINI_API_KEY),
    primaryModel: DEFAULT_MODEL,
    fallbackModel: DEFAULT_FALLBACK_MODEL,
    maxConcurrency: MAX_CONCURRENCY,
    activeInFlight: activeCount,
    queuedRequests: waitQueue.length,
    cacheEntries: responseCache.size,
    totalRequests: usageStats.totalRequests,
    liveCalls: usageStats.liveCalls,
    cacheHits: usageStats.cacheHits,
    dedupedHits: usageStats.dedupedHits,
    failures: usageStats.failures,
    retriesTotal: usageStats.retriesTotal,
    inputTokensEst: usageStats.inputTokensEst,
    outputTokensEst: usageStats.outputTokensEst,
    estimatedCostUsd: Number(estCostUsd.toFixed(6)),
    avgDurationMs,
    lastModel: usageStats.lastModel,
    lastError: usageStats.lastError,
    byTag: usageStats.byTag,
  };
}
