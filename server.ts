import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { getApps, getApp, initializeApp as initAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { registerDevlearnRoutes, verifyAdminToken } from './server/apiRoutes';
import { registerProjectRoutes } from './server/projectRoutes';
import { registerInterviewRoutes } from './server/interviewRoutes';
import { registerGameRoutes } from './server/gameRoutes';
import { registerDsaRoutes } from './server/dsaRoutes';
import { registerExamRoutes } from './server/examRoutes';
import { registerDsaPdfRoutes } from './server/dsaPdfRoutes';
import { getAiUsageSnapshot, runManagedGeminiInteraction } from './server/aiManager';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Initialize Firebase Admin for zero-IAM cryptographic ID token verification
const adminApp = getApps().length
  ? getApp()
  : initAdminApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAdminAuth(adminApp);

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

// In-memory YouTube search cache & quota tracking (respects free-tier 10,000 units/day)
interface CacheEntry {
  expiresAt: number;
  payload: unknown;
}
const ytCache = new Map<string, CacheEntry>();
const ytInFlight = new Map<string, Promise<unknown>>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
let ytDailyQuotaDate = new Date().toISOString().slice(0, 10);
let ytQuotaUnitsUsed = 0;
const YT_DAILY_QUOTA_LIMIT = 10000;

let aiRequestsToday = 0;
let aiDate = new Date().toISOString().slice(0, 10);

function resetDailyCountersIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== ytDailyQuotaDate) {
    ytDailyQuotaDate = today;
    ytQuotaUnitsUsed = 0;
  }
  if (today !== aiDate) {
    aiDate = today;
    aiRequestsToday = 0;
  }
}

function parseIsoDurationSeconds(iso?: string): number {
  if (!iso) return 0;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}

function parseIsoDuration(iso?: string): string {
  if (!iso) return '';
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '';
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

async function tryVerifyToken(req: Request): Promise<{ uid: string; email?: string; emailVerified?: boolean } | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
  } catch {
    return null;
  }
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

const INSTANCE_ID = process.env.INSTANCE_ID || os.hostname() || 'devlearn-node-1';

// Cross-origin access for global internet clients & reverse proxies / load balancers
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, x-devlearn-student-id, x-devlearn-player-token'
  );
  res.setHeader('X-Server-Instance', INSTANCE_ID);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Download-Options', 'noopen');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader(
    'Permissions-Policy',
    'camera=(self), microphone=(self), geolocation=(self), payment=()'
  );
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

app.get('/api/cluster/status', (_req: Request, res: Response) => {
  return res.json({
    ok: true,
    instanceId: INSTANCE_ID,
    hostBinding: '0.0.0.0',
    port: PORT,
    trustProxy: true,
    loadBalancerConfig: ['nginx.conf (least_conn)', 'docker-compose.yml (3 replicas)'],
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.get('/api/ai/usage', (_req: Request, res: Response) => {
  return res.json({
    ok: true,
    ai: getAiUsageSnapshot(),
  });
});

const generalApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please slow down and try again shortly.' },
});

const strictAuthPayLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication or payment attempts. Please wait a minute.' },
});

app.use('/api', generalApiLimiter);
app.use('/api/admin/login', strictAuthPayLimiter);
app.use('/api/admin/setup', strictAuthPayLimiter);
app.use('/api/payments', strictAuthPayLimiter);

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests. Please wait a moment and try again.' },
});

const ytLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many video discovery requests. Please wait a moment.' },
});

app.get('/api/health', (_req: Request, res: Response) => {
  resetDailyCountersIfNeeded();
  res.json({
    status: 'ok',
    integrations: {
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY),
      firebaseProjectId: firebaseConfig.projectId,
      supabaseConfigured: Boolean(
        (process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) &&
          (process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
      ),
    },
    quota: {
      youtubeUnitsUsed: ytQuotaUnitsUsed,
      youtubeDailyLimit: YT_DAILY_QUOTA_LIMIT,
      cacheEntries: ytCache.size,
      aiRequestsToday,
    },
  });
});

// Admin-only usage telemetry endpoint (verifies Firebase ID token + bootstrap email)
const BOOTSTRAP_ADMIN_EMAIL = 'datasciencecity23@gmail.com';
app.get('/api/admin/metrics', async (req: Request, res: Response) => {
  const user = await tryVerifyToken(req);
  if (!user || !user.emailVerified || user.email !== BOOTSTRAP_ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  resetDailyCountersIfNeeded();
  return res.json({
    youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    youtubeUnitsUsed: ytQuotaUnitsUsed,
    youtubeDailyLimit: YT_DAILY_QUOTA_LIMIT,
    cacheEntries: ytCache.size,
    aiRequestsToday,
    date: ytDailyQuotaDate,
  });
});

// YouTube Data API v3 Search + Optional Gemini Relevance Ranking
const ytQuerySchema = z.object({
  career: z.string().max(100).optional().default(''),
  skill: z.string().max(120).optional().default(''),
  language: z.enum(['English', 'Hindi', 'Telugu']).default('English'),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
  q: z.string().max(140).optional().default(''),
  careerId: z.string().max(100).optional().default(''),
  skillId: z.string().max(100).optional().default(''),
  pageToken: z.string().max(120).optional().default(''),
});

interface RawVideoCandidate {
  videoId: string;
  title: string;
  channelTitle: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  publishedAt: string;
  duration: string;
  durationSeconds: number;
  viewCount: number;
  likeCount: number;
  qualityScore: number;
  defaultAudioLanguage?: string;
  defaultLanguage?: string;
  language: 'English' | 'Hindi' | 'Telugu' | 'Unverified';
  languageConfidence: 'verified' | 'metadata' | 'unverified';
  careerId: string;
  skillId: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  aiRankScore?: number;
  aiReason?: string;
  source: 'youtube_api';
}

function detectLanguageMatch(
  target: 'English' | 'Hindi' | 'Telugu',
  title: string,
  description: string,
  defaultAudioLang?: string,
  defaultLang?: string
): { language: 'English' | 'Hindi' | 'Telugu' | 'Unverified'; confidence: 'verified' | 'metadata' | 'unverified' } {
  const combined = `${title} ${description}`.toLowerCase();
  const audio = (defaultAudioLang || defaultLang || '').toLowerCase();

  if (target === 'Telugu') {
    if (audio.startsWith('te')) return { language: 'Telugu', confidence: 'metadata' };
    if (/telugu|[\u0C00-\u0C7F]/.test(combined)) return { language: 'Telugu', confidence: 'metadata' };
    return { language: 'Unverified', confidence: 'unverified' };
  }
  if (target === 'Hindi') {
    if (audio.startsWith('hi')) return { language: 'Hindi', confidence: 'metadata' };
    if (/hindi|[\u0900-\u097F]/.test(combined)) return { language: 'Hindi', confidence: 'metadata' };
    return { language: 'Unverified', confidence: 'unverified' };
  }
  if (audio.startsWith('en')) return { language: 'English', confidence: 'metadata' };
  if (/english|course|tutorial|beginner|crash course|full course/.test(combined) && !/hindi|telugu/.test(combined)) {
    return { language: 'English', confidence: 'metadata' };
  }
  return { language: 'Unverified', confidence: 'unverified' };
}

const VALID_YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

async function runYouTubeCandidateQuery(params: {
  apiKey: string;
  query: string;
  language: 'English' | 'Hindi' | 'Telugu';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  career: string;
  skill: string;
  careerId: string;
  skillId: string;
  videoDuration: 'long' | 'medium';
  pageToken?: string;
}): Promise<{ videos: RawVideoCandidate[]; nextPageToken: string | null }> {
  const { apiKey, query, language, level, career, skill, careerId, skillId, videoDuration, pageToken } = params;
  const langCode = language === 'Hindi' ? 'hi' : language === 'Telugu' ? 'te' : 'en';
  const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
  searchUrl.searchParams.set('part', 'snippet');
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('maxResults', '20');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('videoDuration', videoDuration);
  searchUrl.searchParams.set('videoEmbeddable', 'true');
  searchUrl.searchParams.set('order', 'relevance');
  searchUrl.searchParams.set('relevanceLanguage', langCode);
  searchUrl.searchParams.set('safeSearch', 'strict');
  searchUrl.searchParams.set('key', apiKey);
  if (pageToken) searchUrl.searchParams.set('pageToken', pageToken);

  const searchResp = await fetch(searchUrl.toString());
  ytQuotaUnitsUsed += 100;
  if (!searchResp.ok) {
    const errText = await searchResp.text();
    throw new Error(`YouTube Data API error (${searchResp.status}): ${errText.slice(0, 200)}`);
  }

  const searchData = (await searchResp.json()) as {
    nextPageToken?: string;
    items?: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        channelTitle?: string;
        description?: string;
        publishedAt?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string }; default?: { url?: string } };
      };
    }>;
  };

  const items = (searchData.items || []).filter(
    (item) => typeof item.id?.videoId === 'string' && VALID_YT_ID_REGEX.test(item.id.videoId)
  );
  const ids = items.map((item) => item.id!.videoId!).join(',');

  const detailsMap = new Map<
    string,
    {
      duration: string;
      durationSeconds: number;
      viewCount: number;
      likeCount: number;
      defaultAudioLanguage?: string;
      defaultLanguage?: string;
      embeddable: boolean;
      privacyStatus: string;
    }
  >();

  if (ids) {
    const detailsUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
    detailsUrl.searchParams.set('part', 'contentDetails,snippet,statistics,status');
    detailsUrl.searchParams.set('id', ids);
    detailsUrl.searchParams.set('key', apiKey);
    const detailsResp = await fetch(detailsUrl.toString());
    ytQuotaUnitsUsed += 1;
    if (detailsResp.ok) {
      const detailsData = (await detailsResp.json()) as {
        items?: Array<{
          id: string;
          contentDetails?: { duration?: string };
          snippet?: { defaultAudioLanguage?: string; defaultLanguage?: string };
          statistics?: { viewCount?: string; likeCount?: string };
          status?: { embeddable?: boolean; privacyStatus?: string };
        }>;
      };
      for (const d of detailsData.items || []) {
        detailsMap.set(d.id, {
          duration: parseIsoDuration(d.contentDetails?.duration),
          durationSeconds: parseIsoDurationSeconds(d.contentDetails?.duration),
          viewCount: Number(d.statistics?.viewCount || 0),
          likeCount: Number(d.statistics?.likeCount || 0),
          defaultAudioLanguage: d.snippet?.defaultAudioLanguage,
          defaultLanguage: d.snippet?.defaultLanguage,
          embeddable: d.status?.embeddable !== false,
          privacyStatus: d.status?.privacyStatus || 'public',
        });
      }
    }
  }

  const stopWords = new Set(['full', 'course', 'tutorial', 'beginner', 'intermediate', 'advanced', 'learn', 'with', 'for', 'and', 'the', 'from', 'zero', 'hero', 'in', 'english', 'hindi', 'telugu', 'developer', 'engineer', 'guide']);
  const relevanceTokens = `${career} ${skill} ${query}`
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((tok) => tok.length >= 2 && !stopWords.has(tok));

  const minSeconds = videoDuration === 'long' ? 900 : 240; // >=15m for long, >=4m for fallback (always rejects Shorts)

  const videos = items
    .map((item) => {
      const videoId = item.id!.videoId!;
      if (!VALID_YT_ID_REGEX.test(videoId)) return null;
      const snippet = item.snippet || {};
      const detail = detailsMap.get(videoId);
      if (detail && (!detail.embeddable || detail.privacyStatus !== 'public')) return null;

      const title = snippet.title || 'NEXORA Video Lesson';
      const description = snippet.description || '';
      const durationSeconds = detail?.durationSeconds || 0;
      const viewCount = detail?.viewCount || 0;
      const likeCount = detail?.likeCount || 0;
      const lowerText = `${title} ${description}`.toLowerCase();

      if (/#shorts|\bshorts\b|\byoutube shorts\b/.test(lowerText)) return null;
      if (durationSeconds > 0 && durationSeconds < minSeconds) return null;

      const matchedTokens = relevanceTokens.filter((tok) => lowerText.includes(tok));
      if (relevanceTokens.length > 0 && matchedTokens.length === 0) return null;

      const langInfo = detectLanguageMatch(
        language,
        title,
        description,
        detail?.defaultAudioLanguage,
        detail?.defaultLanguage
      );

      // Prioritize verified target-language videos (especially Hindi/Telugu) over high-view English videos
      const langBonus = langInfo.language === language ? 42 : 0;
      const viewScore = Math.min(30, Math.log10(Math.max(10, viewCount)) * 5);
      const likeScore = Math.min(18, Math.log10(Math.max(1, likeCount)) * 4.5);
      const likeRatio = viewCount > 0 ? Math.min(0.1, likeCount / viewCount) : 0;
      const engagementScore = (likeRatio / 0.1) * 10;
      const depthBonus = durationSeconds >= 3600 ? 10 : durationSeconds >= 1200 ? 7 : 4;
      const relevanceScore = relevanceTokens.length > 0
        ? Math.min(12, (matchedTokens.length / Math.min(relevanceTokens.length, 3)) * 12)
        : 6;
      const qualityScore = Math.round(langBonus + viewScore + likeScore + engagementScore + depthBonus + relevanceScore);

      return {
        videoId,
        title,
        channelTitle: snippet.channelTitle || 'YouTube Educator',
        description: description.slice(0, 260),
        thumbnailUrl:
          snippet.thumbnails?.high?.url ||
          snippet.thumbnails?.medium?.url ||
          snippet.thumbnails?.default?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        publishedAt: snippet.publishedAt || '',
        duration: detail?.duration || '',
        durationSeconds,
        viewCount,
        likeCount,
        qualityScore,
        defaultAudioLanguage: detail?.defaultAudioLanguage,
        defaultLanguage: detail?.defaultLanguage,
        language: langInfo.language,
        languageConfidence: langInfo.confidence,
        careerId: careerId || '',
        skillId: skillId || '',
        level,
        source: 'youtube_api' as const,
      } as RawVideoCandidate;
    })
    .filter((v): v is RawVideoCandidate => v !== null)
    .sort((a, b) => b.qualityScore - a.qualityScore);

  return { videos, nextPageToken: searchData.nextPageToken || null };
}

app.get('/api/youtube/search', ytLimiter, async (req: Request, res: Response) => {
  resetDailyCountersIfNeeded();
  const parsed = ytQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid search parameters.', details: parsed.error.flatten() });
  }

  const { career, skill, language, level, q, careerId, skillId, pageToken } = parsed.data;
  const rawTopic = q.trim() || [skill, career].filter(Boolean).join(' ') || `${career} tutorial`;
  const hasFullCourseKeyword = /full\s*course|complete\s*course|bootcamp|masterclass/i.test(rawTopic);
  const roleHint = career && !rawTopic.toLowerCase().includes(career.toLowerCase()) ? ` ${career}` : '';
  const searchQuery = `${rawTopic}${roleHint}${hasFullCourseKeyword ? '' : ' full course'} ${level} in ${language}`
    .replace(/\bplaylist\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const cacheKey = `embed-v3|${searchQuery.toLowerCase()}|${language}|${level}|${pageToken}`;

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return res.json({
      configured: false,
      query: searchQuery,
      language,
      level,
      videos: [],
      nextPageToken: null,
      cached: false,
      fullCourseOnly: true,
      message:
        'Video API key (YOUTUBE_API_KEY) is not configured on the server yet. Admin-verified lessons remain playable inside NEXORA.',
    });
  }

  const cached = ytCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json({ ...(cached.payload as Record<string, unknown>), cached: true });
  }

  if (ytQuotaUnitsUsed >= YT_DAILY_QUOTA_LIMIT - 120) {
    return res.status(429).json({
      error: 'Daily video API safety limit reached. Showing cached verified lessons inside NEXORA.',
      configured: true,
      query: searchQuery,
      videos: [],
    });
  }

  if (ytInFlight.has(cacheKey)) {
    try {
      const result = await ytInFlight.get(cacheKey);
      return res.json({ ...(result as Record<string, unknown>), cached: true });
    } catch (err) {
      return res.status(502).json({ error: err instanceof Error ? err.message : 'Video lookup failed.' });
    }
  }

  const fetchPromise = (async () => {
    const primary = await runYouTubeCandidateQuery({
      apiKey,
      query: searchQuery,
      language,
      level,
      career,
      skill,
      careerId,
      skillId,
      videoDuration: 'long',
      pageToken,
    });

    const seen = new Set(primary.videos.map((v) => v.videoId));
    let combined = [...primary.videos];
    const targetLangCount = combined.filter((v) => v.language === language).length;

    // Fallback: if strict long-only returned too few results or very few Telugu/Hindi lessons, pull medium embeddable single videos
    if (!pageToken && (combined.length < 3 || (language !== 'English' && targetLangCount < 2))) {
      const fallbackQuery = `${rawTopic} tutorial in ${language}`.replace(/\bplaylist\b/gi, '').replace(/\s+/g, ' ').trim();
      try {
        const extra = await runYouTubeCandidateQuery({
          apiKey,
          query: fallbackQuery,
          language,
          level,
          career,
          skill,
          careerId,
          skillId,
          videoDuration: 'medium',
        });
        for (const v of extra.videos) {
          if (!seen.has(v.videoId)) {
            seen.add(v.videoId);
            combined.push(v);
          }
        }
      } catch {
        // Keep primary embeddable candidates if fallback fails
      }
    }

    let videos = combined.sort((a, b) => b.qualityScore - a.qualityScore).slice(0, 12);

    // Optional Gemini metadata-only ranking (never fabricates video IDs)
    let aiRanked = false;
    if (ai && videos.length > 1) {
      try {
        aiRequestsToday += 1;
        const rankingInput = videos.map((v) => ({
          videoId: v.videoId,
          title: v.title,
          channel: v.channelTitle,
          duration: v.duration,
          views: v.viewCount,
          likes: v.likeCount,
          languageTag: v.language,
          publishedAt: v.publishedAt.slice(0, 10),
        }));
        const ranked = await runManagedGeminiInteraction(ai, {
          tag: 'yt-rank',
          system_instruction:
            'Rank real YouTube course metadata using only provided fields. Prioritize exact target language matches and embeddable single-video tutorials. Return JSON {"rankings":[{"videoId":"...","score":0-100,"reason":"short"}]} only.',
          input: `Career="${career || 'Dev'}", Skill="${skill || rawTopic}", Level="${level}", Lang="${language}". Candidates:\n${JSON.stringify(rankingInput)}`,
          thinkingLevel: 'low',
          cacheTtlMs: 1000 * 60 * 60 * 3,
          timeoutMs: 12000,
        });
        const text = ranked.outputText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const parsedRank = JSON.parse(text) as {
          rankings?: Array<{ videoId: string; score: number; reason: string }>;
        };
        if (parsedRank.rankings?.length) {
          const scoreMap = new Map(parsedRank.rankings.map((r) => [r.videoId, r]));
          videos = videos
            .map((v) => {
              const r = scoreMap.get(v.videoId);
              return r ? { ...v, aiRankScore: Math.round(Math.max(0, Math.min(100, r.score))), aiReason: r.reason.slice(0, 140) } : v;
            })
            .sort((a, b) => {
              const aLang = a.language === language ? 25 : 0;
              const bLang = b.language === language ? 25 : 0;
              return ((b.aiRankScore ?? 0) * 0.5 + b.qualityScore * 0.5 + bLang) - ((a.aiRankScore ?? 0) * 0.5 + a.qualityScore * 0.5 + aLang);
            });
          aiRanked = true;
        }
      } catch {
        // Keep quality-sorted YouTube order if ranking fails
      }
    }

    const payload = {
      configured: true,
      query: searchQuery,
      language,
      level,
      fullCourseOnly: true,
      embeddableOnly: true,
      videos,
      nextPageToken: primary.nextPageToken,
      aiRanked,
      verifiedAt: new Date().toISOString(),
      quotaUnitsUsed: ytQuotaUnitsUsed,
    };

    ytCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return payload;
  })();

  ytInFlight.set(cacheKey, fetchPromise);
  try {
    const result = await fetchPromise;
    return res.json({ ...(result as Record<string, unknown>), cached: false });
  } catch (err) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Unable to reach YouTube Data API.',
      configured: true,
      query: searchQuery,
      videos: [],
    });
  } finally {
    ytInFlight.delete(cacheKey);
  }
});

// Validate a single YouTube video ID for public embeddable playback inside NEXORA
app.get('/api/youtube/validate', ytLimiter, async (req: Request, res: Response) => {
  const videoId = String(req.query.videoId || '').trim();
  if (!VALID_YT_ID_REGEX.test(videoId)) {
    return res.status(400).json({ valid: false, embeddable: false, reason: 'Invalid single YouTube video ID format.' });
  }
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return res.json({ valid: true, embeddable: true, unverified: true, videoId });
  }
  try {
    const detailsUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
    detailsUrl.searchParams.set('part', 'status,contentDetails,snippet');
    detailsUrl.searchParams.set('id', videoId);
    detailsUrl.searchParams.set('key', apiKey);
    const resp = await fetch(detailsUrl.toString());
    ytQuotaUnitsUsed += 1;
    if (!resp.ok) return res.json({ valid: false, embeddable: false, reason: 'Could not verify video status.' });
    const data = (await resp.json()) as {
      items?: Array<{
        id: string;
        status?: { embeddable?: boolean; privacyStatus?: string };
        contentDetails?: { duration?: string };
        snippet?: { title?: string; channelTitle?: string; description?: string };
      }>;
    };
    const item = data.items?.[0];
    if (!item) {
      return res.json({ valid: false, embeddable: false, reason: 'Video was removed or is unavailable.' });
    }
    const embeddable = item.status?.embeddable !== false;
    const isPublic = item.status?.privacyStatus === 'public';
    return res.json({
      valid: embeddable && isPublic,
      embeddable,
      privacyStatus: item.status?.privacyStatus || 'unknown',
      videoId,
      title: item.snippet?.title,
      channelTitle: item.snippet?.channelTitle,
      duration: parseIsoDuration(item.contentDetails?.duration),
      reason: !embeddable
        ? 'Video owner disabled embedded playback.'
        : !isPublic
        ? 'Video is private or unlisted.'
        : undefined,
    });
  } catch {
    return res.status(502).json({ valid: false, embeddable: false, reason: 'Unable to validate video right now.' });
  }
});

// Resolve an alternative verified, embeddable single YouTube video ID automatically when a lesson fails
app.get('/api/youtube/resolve', ytLimiter, async (req: Request, res: Response) => {
  const topic = String(req.query.topic || 'programming tutorial').trim().slice(0, 120);
  const rawLang = String(req.query.language || 'English');
  const language: 'English' | 'Hindi' | 'Telugu' =
    rawLang === 'Hindi' || rawLang === 'Telugu' ? rawLang : 'English';
  const excludeIds = new Set(
    String(req.query.excludeIds || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );

  // First check warm cache so auto-recovery costs zero YouTube quota!
  const topicTokens = topic.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
  for (const entry of ytCache.values()) {
    const payload = entry.payload as { videos?: RawVideoCandidate[] } | undefined;
    if (!Array.isArray(payload?.videos)) continue;
    const match = payload.videos.find((v) => {
      if (!VALID_YT_ID_REGEX.test(v.videoId) || excludeIds.has(v.videoId)) return false;
      const titleLow = `${v.title} ${v.description}`.toLowerCase();
      return topicTokens.length === 0 || topicTokens.some((tok) => titleLow.includes(tok));
    });
    if (match) {
      return res.json({ found: true, cached: true, video: match });
    }
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || ytQuotaUnitsUsed >= YT_DAILY_QUOTA_LIMIT - 120) {
    return res.json({ found: false, video: null, error: 'No cached alternative video available right now.' });
  }

  try {
    const cleanQuery = `${topic} tutorial in ${language}`.replace(/\bplaylist\b/gi, '').trim();
    const resQuery = await runYouTubeCandidateQuery({
      apiKey,
      query: cleanQuery,
      language,
      level: 'Beginner',
      career: '',
      skill: topic,
      careerId: '',
      skillId: '',
      videoDuration: 'medium',
    });
    const pick = resQuery.videos.find((v) => VALID_YT_ID_REGEX.test(v.videoId) && !excludeIds.has(v.videoId));
    if (pick) {
      return res.json({ found: true, cached: false, video: pick });
    }
    return res.json({ found: false, video: null, error: 'No playable alternative video found for this topic.' });
  } catch {
    return res.status(502).json({ found: false, video: null, error: 'Video resolver temporarily unavailable.' });
  }
});

// DEVPATH AI Career Assistant
const assistantSchema = z.object({
  message: z.string().min(2).max(2000),
  language: z.enum(['English', 'Hindi', 'Telugu']).default('English'),
  previousInteractionId: z.string().max(200).optional(),
  studentContext: z
    .object({
      selectedCareers: z.array(z.string().max(80)).max(5).optional(),
      completedSkills: z.array(z.string().max(120)).max(30).optional(),
      level: z.string().max(40).optional(),
    })
    .optional(),
});

app.post('/api/ai/assistant', aiLimiter, async (req: Request, res: Response) => {
  resetDailyCountersIfNeeded();
  const parsed = assistantSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a valid question (2–2000 characters).' });
  }
  if (!ai) {
    return res.status(503).json({
      error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
    });
  }

  const user = await tryVerifyToken(req);
  const { message, language, previousInteractionId, studentContext } = parsed.data;

  const contextSummary = studentContext
    ? `\nStudent context: target careers=${(studentContext.selectedCareers || []).join(', ') || 'undecided'}; completed skills=${(studentContext.completedSkills || []).slice(0, 20).join(', ') || 'none yet'}; level=${studentContext.level || 'Beginner'}.`
    : '';

  const systemInstruction = `You are DEVPATH AI, a practical career mentor for college students learning software engineering, data, AI, cloud, security, mobile, design, product, and database skills.
Respond clearly in ${language}.
Rules:
1. Structure advice into concise, actionable steps (e.g., Current level, Next skills in order, Suggested hands-on project, Interview tip).
2. Never fabricate YouTube URLs, fake video IDs, fake salary numbers, or fake employment statistics.
3. Explicitly note that your guidance is AI-generated and advise verifying official documentation links and curated tutorials inside DEVPATH.
4. Recommend exploring the relevant DEVPATH roadmap page (e.g., Data Analyst, AI Engineer, Frontend Developer, etc.) when helpful.${contextSummary}`;

  try {
    aiRequestsToday += 1;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: message,
      system_instruction: systemInstruction,
      previous_interaction_id: previousInteractionId || undefined,
      generation_config: { thinking_level: 'low' },
    });

    const reply =
      interaction.output_text ||
      (interaction.steps || [])
        .filter((s) => s.type === 'model_output')
        .flatMap((s) => s.content || [])
        .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && 'text' in c && Boolean(c.text))
        .map((c) => c.text)
        .join('\n') ||
      'No response generated. Please rephrase your question.';

    return res.json({
      reply,
      interactionId: interaction.id,
      language,
      authenticated: Boolean(user),
      disclaimer:
        'AI-generated career guidance. Verify external links, roadmap prerequisites, and tutorial details independently.',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI request failed.';
    return res.status(500).json({ error: msg });
  }
});

// AI Resume Feedback
const resumeFeedbackSchema = z.object({
  roleCategory: z.string().max(120),
  experienceLevel: z.string().max(40),
  summary: z.string().max(1500).default(''),
  skills: z.string().max(1500).default(''),
  projects: z.string().max(2500).default(''),
  experience: z.string().max(2500).default(''),
});

app.post('/api/ai/resume-feedback', aiLimiter, async (req: Request, res: Response) => {
  resetDailyCountersIfNeeded();
  const parsed = resumeFeedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid resume data for review.' });
  }
  if (!ai) {
    return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
  }

  const { roleCategory, experienceLevel, summary, skills, projects, experience } = parsed.data;
  try {
    aiRequestsToday += 1;
    const result = await runManagedGeminiInteraction(ai, {
      tag: 'resume-feedback',
      system_instruction:
        'Honest technical resume reviewer for students. Never promise guaranteed ATS scores or jobs. Use crisp markdown bullets.',
      input: `Role: "${roleCategory}" (${experienceLevel}).\nSummary: ${summary.slice(0, 600) || '(empty)'}\nSkills: ${skills.slice(0, 600) || '(empty)'}\nProjects: ${projects.slice(0, 1000) || '(empty)'}\nExperience: ${experience.slice(0, 1000) || '(empty)'}\nGive: (1) Top 3 strengths, (2) Top 4 stronger wording fixes, (3) Worthwhile missing keywords.`,
      thinkingLevel: 'low',
      cacheTtlMs: 1000 * 60 * 15,
      maxOutputChars: 3500,
    });
    return res.json({
      feedback: result.outputText || 'Unable to generate feedback.',
      disclaimer:
        'AI-generated suggestions only. DEVPATH does not guarantee ATS scores or hiring outcomes.',
    });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Resume review failed.' });
  }
});

registerDevlearnRoutes(app, {
  ai,
  tryVerifyFirebase: tryVerifyToken,
  bootstrapAdminEmail: BOOTSTRAP_ADMIN_EMAIL,
  incrementAiCounter: () => {
    resetDailyCountersIfNeeded();
    aiRequestsToday += 1;
  },
  getQuotaSnapshot: () => {
    resetDailyCountersIfNeeded();
    return {
      youtubeUnitsUsed: ytQuotaUnitsUsed,
      youtubeDailyLimit: YT_DAILY_QUOTA_LIMIT,
      cacheEntries: ytCache.size,
      aiRequestsToday,
    };
  },
});

registerProjectRoutes(app, {
  ai,
  verifyAdminToken,
  tryVerifyFirebase: tryVerifyToken,
  bootstrapAdminEmail: BOOTSTRAP_ADMIN_EMAIL,
  incrementAiCounter: () => {
    resetDailyCountersIfNeeded();
    aiRequestsToday += 1;
  },
});

registerInterviewRoutes(app, {
  ai,
  tryVerifyFirebase: tryVerifyToken,
  incrementAiCounter: () => {
    resetDailyCountersIfNeeded();
    aiRequestsToday += 1;
  },
});

registerGameRoutes(app, {
  ai,
  verifyAdminToken,
  tryVerifyFirebase: tryVerifyToken,
  bootstrapAdminEmail: BOOTSTRAP_ADMIN_EMAIL,
  incrementAiCounter: () => {
    resetDailyCountersIfNeeded();
    aiRequestsToday += 1;
  },
});

registerDsaRoutes(app, {
  tryVerifyFirebase: tryVerifyToken,
});

registerExamRoutes(app, {
  tryVerifyFirebase: tryVerifyToken,
});

registerDsaPdfRoutes(app);

// Health & Scalability Readiness Endpoint (for load balancers / multi-instance monitoring)
app.get('/api/health', (_req: Request, res: Response) => {
  const mem = process.memoryUsage();
  return res.status(200).json({
    ok: true,
    status: 'healthy',
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: {
      rss: Math.round(mem.rss / (1024 * 1024)),
      heapUsed: Math.round(mem.heapUsed / (1024 * 1024)),
    },
    cacheEntries: ytCache.size,
    nodeVersion: process.version,
    timestamp: new Date().toISOString(),
  });
});

// Prune expired/oversized cache entries every 10 minutes to prevent memory growth
const CACHE_MAX_ENTRIES = 250;
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of ytCache.entries()) {
    if (v.expiresAt <= now) ytCache.delete(k);
  }
  while (ytCache.size > CACHE_MAX_ENTRIES) {
    const firstKey = ytCache.keys().next().value;
    if (!firstKey) break;
    ytCache.delete(firstKey);
  }
}, 10 * 60 * 1000).unref();

// Google Search Console HTML verification file
app.get('/google333e228647f6b5df.html', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send('google-site-verification: google333e228647f6b5df.html');
});

// Centralized API error handler (prevents crashes or stack leaks)
app.use('/api', (err: Error, _req: Request, res: Response, _next: express.NextFunction) => {
  console.error('[API Error]', err.message);
  if (res.headersSent) return;
  return res.status(500).json({ error: 'Temporary server error. Please retry shortly.' });
});

// Mount Vite in dev or static dist in production
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          maxAge: '1h',
          etag: true,
        })
      );
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DEVPATH server listening on http://localhost:${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('[UnhandledRejection]', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[UncaughtException]', err.message);
});

startServer().catch((err) => {
  console.error('Failed to start DEVPATH server:', err);
  process.exit(1);
});
