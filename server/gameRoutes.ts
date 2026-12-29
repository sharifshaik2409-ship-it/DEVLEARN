import type { Express, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { z } from 'zod';
import type { GoogleGenAI } from '@google/genai';
import { BUILTIN_ARENA_GAMES, getPublicGameSummary, stripChallengeAnswers } from '../src/data/gameArenaCatalog';
import {
  ARENA_ACHIEVEMENTS,
  GAME_DOMAINS,
  type ArenaGameDef,
  type GameChallengeDef,
  type GameDomain,
  type GameEngineType,
  type GameLeaderboardEntry,
} from '../src/types/gameArena';
import { runSafeSqlQuery } from '../src/lib/sqlSandbox';
import {
  getGameStore,
  getOrCreatePlayerProfile,
  hashPassword,
  issuePlayerSession,
  normalizePlayerUsername,
  persistGameStore,
  resolvePlayerSession,
  revokePlayerSession,
  verifyPassword,
} from './gameStore';

const attemptLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please pause briefly before trying again.' },
});

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' },
});

const playerAuthSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 characters for your player name.')
    .max(40, 'Player name must be 40 characters or fewer.')
    .regex(/^[a-zA-Z0-9 ._-]+$/, 'Use letters, numbers, spaces, dots, dashes, or underscores.'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .max(100, 'Password is too long.'),
});

const submitSchema = z.object({
  attemptToken: z.string().min(8).max(120),
  gameSlug: z.string().min(2).max(100),
  challengeId: z.string().min(2).max(100),
  mode: z.enum(['Practice', 'Career Mission', 'Timed Challenge', 'Daily Challenge']).default('Career Mission'),
  durationSeconds: z.number().min(0).max(3600).default(15),
  submission: z.object({
    buggyLineIndex: z.number().optional(),
    fixId: z.string().max(60).optional(),
    sequenceOrder: z.array(z.string().max(60)).max(20).optional(),
    slotMap: z.record(z.string().max(60), z.array(z.string().max(60)).max(6)).optional(),
    sqlQuery: z.string().max(1500).optional(),
    selectedOptionId: z.string().max(60).optional(),
    parameterValue: z.number().optional(),
  }),
});

const assistantSchema = z.object({
  gameSlug: z.string().min(2).max(100),
  challengeId: z.string().min(2).max(100),
  question: z.string().min(2).max(1000),
  requestType: z.enum(['hint', 'explain', 'example']).default('hint'),
  hintLevel: z.number().int().min(1).max(3).default(1),
});

const adminOverrideSchema = z.object({
  isPublished: z.boolean().optional(),
  baseXp: z.number().min(10).max(500).optional(),
  description: z.string().min(10).max(400).optional(),
});

const adminNewGameSchema = z.object({
  title: z.string().min(3).max(80),
  domain: z.enum(GAME_DOMAINS as [GameDomain, ...GameDomain[]]),
  engineType: z.enum(['scenario_sim', 'sequence_builder', 'code_debug', 'architecture_board', 'sql_sandbox']),
  tagline: z.string().min(5).max(120),
  description: z.string().min(10).max(350),
  skillsTaught: z.array(z.string().min(2).max(40)).min(1).max(6),
  baseXp: z.number().min(20).max(300).default(70),
  challengeTitle: z.string().min(4).max(100),
  briefing: z.string().min(10).max(350),
  hint: z.string().min(5).max(200),
  explanation: z.string().min(10).max(350),
  optionA: z.string().min(2).max(140),
  optionB: z.string().min(2).max(140),
  optionC: z.string().min(2).max(140),
  correctOptionId: z.enum(['optA', 'optB', 'optC']),
});

// ---------------------------------------------------------------------------
// REAL-TIME PRESENCE & SSE BROADCAST HUB (ZERO FAKE/AUTOMATED USERS)
// ---------------------------------------------------------------------------

const onlinePresence = new Map<string, number>(); // playerId -> lastSeenEpochMs
const sseClients = new Set<Response>();
const ONLINE_WINDOW_MS = 2 * 60 * 1000; // 2 minutes active window

function markPlayerOnline(playerId: string) {
  onlinePresence.set(playerId, Date.now());
}

function isPlayerOnline(playerId: string): boolean {
  const seen = onlinePresence.get(playerId);
  if (!seen) return false;
  if (Date.now() - seen > ONLINE_WINDOW_MS) {
    onlinePresence.delete(playerId);
    return false;
  }
  return true;
}

function evaluateChallengeOnServer(
  game: ArenaGameDef,
  challenge: GameChallengeDef,
  submission: z.infer<typeof submitSchema>['submission']
): { isCorrect: boolean; scorePercent: number; details: string } {
  if (game.engineType === 'code_debug') {
    const lineOk = submission.buggyLineIndex === challenge.buggyLineIndex;
    const fixOk = submission.fixId === challenge.correctFixId;
    const scorePercent = lineOk && fixOk ? 100 : lineOk || fixOk ? 50 : 0;
    return {
      isCorrect: lineOk && fixOk,
      scorePercent,
      details:
        lineOk && fixOk
          ? 'Exact buggy line and patch verified!'
          : lineOk
          ? 'Right buggy line! Re-check the patch options.'
          : fixOk
          ? 'Right fix patch! Now pick the exact buggy line above.'
          : 'Not quite yet — try asking the AI Coach for a Level 1 hint!',
    };
  }

  if (game.engineType === 'sequence_builder') {
    const target = challenge.correctSequenceOrder || [];
    const given = submission.sequenceOrder || [];
    if (target.length === 0) return { isCorrect: false, scorePercent: 0, details: 'Challenge misconfigured.' };
    let matches = 0;
    for (let i = 0; i < target.length; i++) {
      if (given[i] === target[i]) matches += 1;
    }
    const scorePercent = Math.round((matches / target.length) * 100);
    return {
      isCorrect: matches === target.length,
      scorePercent,
      details:
        matches === target.length
          ? 'All steps ordered accurately!'
          : `${matches} of ${target.length} steps are in the correct position.`,
    };
  }

  if (game.engineType === 'architecture_board') {
    const target = challenge.correctSlotMap || {};
    const given = submission.slotMap || {};
    const keys = Object.keys(target);
    let matches = 0;
    for (const k of keys) {
      const want = [...(target[k] || [])].sort().join(',');
      const got = [...(given[k] || [])].sort().join(',');
      if (want && want === got) matches += 1;
    }
    const scorePercent = keys.length ? Math.round((matches / keys.length) * 100) : 0;
    return {
      isCorrect: keys.length > 0 && matches === keys.length,
      scorePercent,
      details:
        matches === keys.length
          ? 'Every architecture slot matches best practice!'
          : `${matches} of ${keys.length} slots have the ideal component.`,
    };
  }

  if (game.engineType === 'sql_sandbox') {
    const q = (submission.sqlQuery || '').trim();
    const qLower = q.toLowerCase();
    const exec = runSafeSqlQuery(q, challenge.sqlTables || []);
    if (exec.error) {
      return { isCorrect: false, scorePercent: 0, details: exec.error };
    }
    const kw = challenge.expectedSqlKeywords || [];
    const kwHits = kw.filter((k) => qLower.includes(k)).length;
    const rowsOk =
      challenge.expectedResultRowsCount === undefined ||
      exec.rows.length === challenge.expectedResultRowsCount;
    const kwOk = kwHits >= Math.max(1, kw.length - 1);
    const isCorrect = rowsOk && kwOk;
    const scorePercent = isCorrect ? 100 : rowsOk || kwOk ? 60 : 25;
    return {
      isCorrect,
      scorePercent,
      details: isCorrect
        ? `Query executed cleanly (${exec.rows.length} rows verified)!`
        : `Query returned ${exec.rows.length} rows. Re-check required SQL clauses (${kw.join(', ')}).`,
    };
  }

  // scenario_sim
  const optionOk = submission.selectedOptionId === challenge.correctOptionId;
  let paramOk = true;
  if (challenge.parameterQuestion) {
    const v = submission.parameterValue;
    paramOk =
      typeof v === 'number' &&
      v >= challenge.parameterQuestion.idealMin &&
      v <= challenge.parameterQuestion.idealMax;
  }
  const scorePercent = optionOk && paramOk ? 100 : optionOk || paramOk ? 55 : 0;
  return {
    isCorrect: optionOk && paramOk,
    scorePercent,
    details:
      optionOk && paramOk
        ? 'Decision and calibration verified!'
        : optionOk
        ? `Right decision! Now tune the slider inside ${challenge.parameterQuestion?.idealMin}–${challenge.parameterQuestion?.idealMax} ${challenge.parameterQuestion?.unit || ''}.`
        : 'Re-read the telemetry and clues carefully — use the AI Coach for a non-spoiling hint.',
  };
}

function getAllGamesMerged(): ArenaGameDef[] {
  const store = getGameStore();
  const base = BUILTIN_ARENA_GAMES.map((g) => {
    const ov = store.gameOverrides[g.slug];
    return ov ? { ...g, ...ov } : g;
  });
  return [...base, ...store.customGames];
}

function buildRealLeaderboard(viewerPlayerId?: string): GameLeaderboardEntry[] {
  const store = getGameStore();
  const gamesBySlug = new Map(getAllGamesMerged().map((g) => [g.slug, g.title]));
  const registeredIds = new Set(Object.values(store.accounts).map((a) => a.playerId));

  // STRICTLY real registered players only — zero fake, seeded, or anonymous guest entries!
  const eligibleProfiles = Object.values(store.profiles).filter(
    (p) => registeredIds.has(p.ownerId) || p.isRegisteredPlayer === true
  );

  const entries: Omit<GameLeaderboardEntry, 'rank'>[] = eligibleProfiles.map((p) => {
    const pAttempts = store.attempts.filter((a) => a.ownerId === p.ownerId);
    const totalAttempts = pAttempts.length;
    const correctAttempts = pAttempts.filter((a) => a.isCorrect).length;
    const accuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
    const uniqueClearedIds = new Set(
      pAttempts.filter((a) => a.isCorrect).map((a) => `${a.gameSlug}:${a.challengeId}`)
    );
    const participatedSet = new Set([
      ...(p.participatedGameSlugs || []),
      ...pAttempts.map((a) => a.gameSlug),
    ]);
    const participatedTitles = Array.from(participatedSet)
      .map((slug) => gamesBySlug.get(slug) || slug)
      .slice(0, 12);

    return {
      playerId: p.ownerId,
      displayName: p.displayName,
      xp: p.xp,
      level: p.level,
      coins: p.coins,
      streak: p.currentStreak,
      completedCount: p.completedGameSlugs.length,
      gamesParticipatedCount: participatedSet.size,
      gamesParticipatedTitles: participatedTitles,
      roundsClearedCount: uniqueClearedIds.size,
      totalAttempts,
      accuracy,
      isOnline: isPlayerOnline(p.ownerId),
      lastActiveAt: p.updatedAt,
      isMe: Boolean(viewerPlayerId && p.ownerId === viewerPlayerId),
    };
  });

  // Sort strictly by points (XP) desc, then rounds cleared desc, then earliest active tiebreak
  entries.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.roundsClearedCount !== a.roundsClearedCount) return b.roundsClearedCount - a.roundsClearedCount;
    return a.displayName.localeCompare(b.displayName);
  });

  return entries.map((item, idx) => ({
    rank: idx + 1,
    ...item,
  }));
}

function broadcastLeaderboardEvent(eventName: string, payload?: Record<string, unknown>) {
  if (sseClients.size === 0) return;
  const leaderboard = buildRealLeaderboard();
  const data = JSON.stringify({
    type: eventName,
    updatedAt: new Date().toISOString(),
    onlineCount: leaderboard.filter((r) => r.isOnline).length,
    totalPlayers: leaderboard.length,
    leaderboard,
    ...(payload || {}),
  });
  for (const client of sseClients) {
    try {
      client.write(`event: leaderboard\ndata: ${data}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function computeDailyChallenge(games: ArenaGameDef[]) {
  const store = getGameStore();
  const today = new Date().toISOString().slice(0, 10);
  if (store.dailyChallengeOverride?.date === today) return store.dailyChallengeOverride;
  const published = games.filter((g) => g.isPublished);
  const hash = today.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const pick = published[hash % Math.max(1, published.length)] || published[0];
  return {
    date: today,
    gameSlug: pick.slug,
    gameTitle: pick.title,
    domain: pick.domain,
    difficulty: pick.challenges[0]?.difficulty || 'Beginner',
    bonusXp: 50,
  };
}

export function registerGameRoutes(
  app: Express,
  opts: {
    ai: GoogleGenAI | null;
    verifyAdminToken: (token: string) => { email: string } | null;
    tryVerifyFirebase: (req: Request) => Promise<{ uid: string; email?: string; emailVerified?: boolean } | null>;
    bootstrapAdminEmail: string;
    incrementAiCounter: () => void;
  }
) {
  const extractBearer = (req: Request): string => {
    const h = req.headers.authorization;
    if (h?.startsWith('Bearer ')) return h.slice(7).trim();
    return '';
  };

  const getPlayerSessionFromReq = (req: Request) => {
    const rawHeader =
      typeof req.headers['x-devlearn-player-token'] === 'string'
        ? req.headers['x-devlearn-player-token'].trim()
        : '';
    const bearer = extractBearer(req);
    const token = rawHeader || (bearer.startsWith('dlg_') ? bearer : '');
    if (!token) return null;
    const session = resolvePlayerSession(token);
    if (session) markPlayerOnline(session.playerId);
    return session;
  };

  const getAdminIdentity = async (req: Request) => {
    const bearer = extractBearer(req);
    if (bearer && !bearer.startsWith('dlg_')) {
      const custom = opts.verifyAdminToken(bearer);
      if (custom) return { uid: `admin:${custom.email}`, isAdmin: true };
    }
    const fb = await opts.tryVerifyFirebase(req);
    if (fb && fb.emailVerified && fb.email === opts.bootstrapAdminEmail) {
      return { uid: fb.uid, isAdmin: true };
    }
    return null;
  };

  // -------------------------------------------------------------------------
  // PLAYER NAME + PASSWORD AUTH (SALTED SCRYPT + OPAQUE SERVER SESSION)
  // -------------------------------------------------------------------------

  app.post('/api/games/auth/register', authLimiter, (req: Request, res: Response) => {
    const parsed = playerAuthSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Enter a valid player name and password.';
      return res.status(400).json({ error: msg });
    }
    const { name, password } = parsed.data;
    const usernameKey = normalizePlayerUsername(name);
    const store = getGameStore();

    if (store.accounts[usernameKey]) {
      return res.status(409).json({
        error: 'That player name is already registered. Switch to Login or choose another name.',
      });
    }

    const playerId = `plr_${crypto.randomBytes(10).toString('hex')}`;
    const now = new Date().toISOString();
    const account = {
      playerId,
      usernameKey,
      displayName: name.trim(),
      passwordHash: hashPassword(password),
      createdAt: now,
      lastLoginAt: now,
    };
    store.accounts[usernameKey] = account;
    const profile = getOrCreatePlayerProfile(playerId, account.displayName, {
      usernameKey,
      isRegisteredPlayer: true,
    });
    profile.updatedAt = now;
    const session = issuePlayerSession(account);
    markPlayerOnline(playerId);
    persistGameStore();
    broadcastLeaderboardEvent('player:registered', { playerName: account.displayName });

    return res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      player: {
        playerId: account.playerId,
        displayName: account.displayName,
      },
      profile,
    });
  });

  app.post('/api/games/auth/login', authLimiter, (req: Request, res: Response) => {
    const parsed = playerAuthSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter your player name and password.' });
    }
    const { name, password } = parsed.data;
    const usernameKey = normalizePlayerUsername(name);
    const store = getGameStore();
    const account = store.accounts[usernameKey];

    if (!account || !verifyPassword(password, account.passwordHash)) {
      return res.status(401).json({ error: 'Invalid player name or password.' });
    }

    account.lastLoginAt = new Date().toISOString();
    const profile = getOrCreatePlayerProfile(account.playerId, account.displayName, {
      usernameKey,
      isRegisteredPlayer: true,
    });
    profile.updatedAt = account.lastLoginAt;
    const session = issuePlayerSession(account);
    markPlayerOnline(account.playerId);
    persistGameStore();
    broadcastLeaderboardEvent('player:login', { playerName: account.displayName });

    return res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      player: {
        playerId: account.playerId,
        displayName: account.displayName,
      },
      profile,
    });
  });

  app.post('/api/games/auth/logout', (req: Request, res: Response) => {
    const rawHeader =
      typeof req.headers['x-devlearn-player-token'] === 'string'
        ? req.headers['x-devlearn-player-token'].trim()
        : '';
    const bearer = extractBearer(req);
    const token = rawHeader || (bearer.startsWith('dlg_') ? bearer : '');
    const session = resolvePlayerSession(token);
    if (session) {
      onlinePresence.delete(session.playerId);
      revokePlayerSession(token);
      broadcastLeaderboardEvent('player:logout');
    }
    return res.json({ ok: true });
  });

  app.get('/api/games/auth/me', (req: Request, res: Response) => {
    const session = getPlayerSessionFromReq(req);
    if (!session) return res.status(401).json({ error: 'Not signed in.' });
    const profile = getOrCreatePlayerProfile(session.playerId, session.displayName, {
      isRegisteredPlayer: true,
    });
    return res.json({
      player: { playerId: session.playerId, displayName: session.displayName },
      profile,
    });
  });

  // -------------------------------------------------------------------------
  // REAL-TIME LIVE LEADERBOARD (REST + SERVER-SENT EVENTS STREAM)
  // -------------------------------------------------------------------------

  app.get('/api/games/leaderboard', (req: Request, res: Response) => {
    const session = getPlayerSessionFromReq(req);
    const leaderboard = buildRealLeaderboard(session?.playerId);
    return res.json({
      updatedAt: new Date().toISOString(),
      onlineCount: leaderboard.filter((r) => r.isOnline).length,
      totalPlayers: leaderboard.length,
      leaderboard,
    });
  });

  app.get('/api/games/leaderboard/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const session = getPlayerSessionFromReq(req);
    if (session) markPlayerOnline(session.playerId);

    const sendSnapshot = () => {
      const leaderboard = buildRealLeaderboard(session?.playerId);
      const payload = JSON.stringify({
        type: 'snapshot',
        updatedAt: new Date().toISOString(),
        onlineCount: leaderboard.filter((r) => r.isOnline).length,
        totalPlayers: leaderboard.length,
        leaderboard,
      });
      res.write(`event: leaderboard\ndata: ${payload}\n\n`);
    };

    sseClients.add(res);
    sendSnapshot();

    const keepAlive = setInterval(() => {
      try {
        res.write(`: heartbeat ${Date.now()}\n\n`);
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // -------------------------------------------------------------------------
  // OVERVIEW & CATALOG
  // -------------------------------------------------------------------------

  app.get('/api/games/overview', async (req: Request, res: Response) => {
    const session = getPlayerSessionFromReq(req);
    const admin = await getAdminIdentity(req);
    const store = getGameStore();
    const games = getAllGamesMerged();
    const published = games.filter((g) => g.isPublished);

    const profile = session
      ? getOrCreatePlayerProfile(session.playerId, session.displayName, { isRegisteredPlayer: true })
      : null;

    const myAttempts = session
      ? store.attempts
          .filter((a) => a.ownerId === session.playerId)
          .slice(-30)
          .reverse()
      : [];

    const accuracy =
      myAttempts.length > 0
        ? Math.round((myAttempts.filter((a) => a.isCorrect).length / myAttempts.length) * 100)
        : 0;

    const clearedUniqueRounds = session
      ? new Set(
          store.attempts
            .filter((a) => a.ownerId === session.playerId && a.isCorrect)
            .map((a) => `${a.gameSlug}:${a.challengeId}`)
        ).size
      : 0;

    const leaderboard = buildRealLeaderboard(session?.playerId);
    const totalRoundsAllGames = published.reduce((sum, g) => sum + g.challenges.length, 0);

    return res.json({
      authenticatedPlayer: session
        ? { playerId: session.playerId, displayName: session.displayName }
        : null,
      profile,
      analytics: {
        totalAttempts: myAttempts.length,
        accuracy,
        gamesCompleted: profile?.completedGameSlugs.length || 0,
        roundsCleared: clearedUniqueRounds,
        totalRoundsAllGames,
        totalAvailableGames: published.length,
        totalAllGames: games.length,
      },
      onlineCount: leaderboard.filter((r) => r.isOnline).length,
      dailyChallenge: computeDailyChallenge(games),
      leaderboard,
      recentAttempts: myAttempts,
      games: published.map(getPublicGameSummary),
      allGamesAdmin: admin?.isAdmin ? games.map(getPublicGameSummary) : undefined,
      achievements: ARENA_ACHIEVEMENTS,
      domains: GAME_DOMAINS,
    });
  });

  // -------------------------------------------------------------------------
  // LAUNCH SINGLE GAME (REQUIRES PLAYER NAME + PASSWORD LOGIN)
  // -------------------------------------------------------------------------

  app.get('/api/games/:slug', (req: Request, res: Response) => {
    const session = getPlayerSessionFromReq(req);
    if (!session) {
      return res.status(401).json({
        error: 'Please sign in with your player name and password to start this game.',
        requiresAuth: true,
      });
    }

    const game = getAllGamesMerged().find((g) => g.slug === req.params.slug && g.isPublished);
    if (!game) return res.status(404).json({ error: 'Game not found.' });

    const profile = getOrCreatePlayerProfile(session.playerId, session.displayName, {
      isRegisteredPlayer: true,
    });
    if (!profile.participatedGameSlugs) profile.participatedGameSlugs = [];
    if (!profile.participatedGameSlugs.includes(game.slug)) {
      profile.participatedGameSlugs.push(game.slug);
      profile.updatedAt = new Date().toISOString();
      persistGameStore();
      broadcastLeaderboardEvent('player:joined_game', {
        playerName: session.displayName,
        gameTitle: game.title,
      });
    } else {
      markPlayerOnline(session.playerId);
    }

    const store = getGameStore();
    const clearedChallengeIds = Array.from(
      new Set(
        store.attempts
          .filter((a) => a.ownerId === session.playerId && a.gameSlug === game.slug && a.isCorrect)
          .map((a) => a.challengeId)
      )
    );

    const attemptToken = `att_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    return res.json({
      game: stripChallengeAnswers(game),
      attemptToken,
      clearedChallengeIds,
      player: {
        playerId: session.playerId,
        displayName: session.displayName,
      },
    });
  });

  // -------------------------------------------------------------------------
  // SERVER-VALIDATED ROUND SUBMISSION (ANTI-CHEAT + REAL-TIME BROADCAST)
  // -------------------------------------------------------------------------

  app.post('/api/games/submit', attemptLimiter, (req: Request, res: Response) => {
    const session = getPlayerSessionFromReq(req);
    if (!session) {
      return res.status(401).json({
        error: 'Please sign in with your player name and password to save scores.',
        requiresAuth: true,
      });
    }

    const parsed = submitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid challenge submission payload.' });
    }
    const { attemptToken, gameSlug, challengeId, mode, durationSeconds, submission } = parsed.data;
    const store = getGameStore();

    if (store.usedAttemptTokens[attemptToken]) {
      return res.status(409).json({
        error: 'This attempt was already scored. Start a fresh try for a new submission.',
      });
    }

    const game = getAllGamesMerged().find((g) => g.slug === gameSlug && g.isPublished);
    if (!game) return res.status(404).json({ error: 'Game not found.' });
    const challenge = game.challenges.find((c) => c.id === challengeId);
    if (!challenge) return res.status(404).json({ error: 'Challenge round not found.' });

    const profile = getOrCreatePlayerProfile(session.playerId, session.displayName, {
      isRegisteredPlayer: true,
    });
    if (!profile.participatedGameSlugs) profile.participatedGameSlugs = [];
    if (!profile.participatedGameSlugs.includes(game.slug)) {
      profile.participatedGameSlugs.push(game.slug);
    }

    const evaluation = evaluateChallengeOnServer(game, challenge, submission);

    let xpAwarded = 0;
    let coinsAwarded = 0;
    const alreadyWonChallenge = store.attempts.some(
      (a) =>
        a.ownerId === session.playerId &&
        a.gameSlug === gameSlug &&
        a.challengeId === challengeId &&
        a.isCorrect
    );

    if (evaluation.isCorrect) {
      const today = new Date().toISOString().slice(0, 10);
      const daily = computeDailyChallenge(getAllGamesMerged());
      const dailyBonus = mode === 'Daily Challenge' && daily.gameSlug === gameSlug ? daily.bonusXp : 0;
      xpAwarded = alreadyWonChallenge ? 10 : challenge.xpReward + dailyBonus;
      coinsAwarded = alreadyWonChallenge ? 5 : challenge.coinsReward;

      profile.xp += xpAwarded;
      profile.coins += coinsAwarded;
      profile.level = Math.max(1, Math.floor(profile.xp / 200) + 1);
      profile.domainXp[game.domain] = (profile.domainXp[game.domain] || 0) + xpAwarded;
      if (!profile.completedGameSlugs.includes(game.slug)) {
        profile.completedGameSlugs.push(game.slug);
      }
      if (!profile.clearedChallengeIds) profile.clearedChallengeIds = [];
      const fullKey = `${game.slug}:${challenge.id}`;
      if (!profile.clearedChallengeIds.includes(fullKey)) {
        profile.clearedChallengeIds.push(fullKey);
      }

      if (profile.lastPlayedDate !== today) {
        const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        profile.currentStreak = profile.lastPlayedDate === yest ? profile.currentStreak + 1 : 1;
        profile.longestStreak = Math.max(profile.longestStreak, profile.currentStreak);
        profile.lastPlayedDate = today;
      }

      for (const ach of ARENA_ACHIEVEMENTS) {
        if (profile.badges.includes(ach.id)) continue;
        const ok =
          (ach.gamesCountThreshold && profile.completedGameSlugs.length >= ach.gamesCountThreshold) ||
          (ach.xpThreshold && profile.xp >= ach.xpThreshold) ||
          (ach.streakThreshold && profile.currentStreak >= ach.streakThreshold) ||
          (ach.domainRequired && (profile.domainXp[ach.domainRequired] || 0) > 0);
        if (ok) profile.badges.push(ach.id);
      }
    }

    profile.updatedAt = new Date().toISOString();
    markPlayerOnline(session.playerId);

    store.usedAttemptTokens[attemptToken] = true;
    const attempt = {
      id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      attemptToken,
      ownerId: session.playerId,
      playerName: session.displayName,
      gameSlug: game.slug,
      gameTitle: game.title,
      domain: game.domain,
      challengeId: challenge.id,
      difficulty: challenge.difficulty,
      mode,
      isCorrect: evaluation.isCorrect,
      scorePercent: evaluation.scorePercent,
      xpAwarded,
      coinsAwarded,
      durationSeconds: Math.round(durationSeconds),
      createdAt: profile.updatedAt,
    };
    store.attempts.push(attempt);
    persistGameStore();

    // Push real-time leaderboard update to ALL connected browsers!
    broadcastLeaderboardEvent('score:updated', {
      playerName: session.displayName,
      gameTitle: game.title,
      xpAwarded,
    });

    const nextAttemptToken = `att_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    return res.json({
      isCorrect: evaluation.isCorrect,
      scorePercent: evaluation.scorePercent,
      details: evaluation.details,
      explanation: evaluation.isCorrect ? challenge.explanation : undefined,
      xpAwarded,
      coinsAwarded,
      alreadyWonChallenge,
      profile,
      nextAttemptToken,
    });
  });

  // -------------------------------------------------------------------------
  // PROGRESSIVE NON-SPOILING AI GAME ASSISTANT (HINTS LEVEL 1 → 2 → 3)
  // -------------------------------------------------------------------------

  app.post('/api/games/assistant', attemptLimiter, async (req: Request, res: Response) => {
    const parsed = assistantSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid assistant request.' });
    const { gameSlug, challengeId, question, requestType, hintLevel } = parsed.data;
    const game = getAllGamesMerged().find((g) => g.slug === gameSlug);
    const challenge = game?.challenges.find((c) => c.id === challengeId);
    if (!game || !challenge) return res.status(404).json({ error: 'Challenge not found.' });

    const fallbackHint =
      hintLevel === 1
        ? `Hint 1/3 (Gentle Nudge): ${challenge.hint}`
        : hintLevel === 2
        ? `Hint 2/3 (Closer Direction): ${challenge.hintLevel2 || challenge.hint}`
        : `Hint 3/3 (Guided Framework): ${challenge.hintLevel3 || challenge.hintLevel2 || challenge.hint} — now try solving the final step yourself!`;

    if (!opts.ai) {
      return res.json({
        reply: fallbackHint,
        hintLevel,
      });
    }

    const levelRules =
      hintLevel === 1
        ? 'LEVEL 1 (First ask): Give ONLY a gentle conceptual nudge or guiding question in 1-2 short sentences. STRICTLY FORBIDDEN: Do NOT give the final answer, option name, exact buggy line number, exact SQL query, or full step-by-step route.'
        : hintLevel === 2
        ? 'LEVEL 2 (Second ask): Narrow focus to the right mechanism, clause, or area to inspect in 2 short sentences. STRICTLY FORBIDDEN: Do NOT reveal the complete route, exact option text, or copy-paste solution.'
        : 'LEVEL 3 (Third ask): Offer a clear structural checklist or unrelated mini-analogy so the student can figure out the final move on their own. Still avoid simply pasting the verbatim answer.';

    try {
      opts.incrementAiCounter();
      const interaction = await opts.ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `You are DEVLEARN's Socratic Career Game Coach inside "${game.title}" (${game.domain}, ${challenge.difficulty} round). Never spoil the entire game route or answer at first. Follow the requested hint level strictly.\n${levelRules}`,
        input: `Challenge: ${challenge.title}\nBriefing: ${challenge.briefing}\nTier Clue: ${
          hintLevel === 1 ? challenge.hint : hintLevel === 2 ? challenge.hintLevel2 || challenge.hint : challenge.hintLevel3 || challenge.hint
        }\nRequest type: ${requestType}\nStudent question: ${question}`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });
      return res.json({
        reply: interaction.output_text?.trim() || fallbackHint,
        hintLevel,
      });
    } catch {
      return res.json({
        reply: fallbackHint,
        hintLevel,
      });
    }
  });

  // -------------------------------------------------------------------------
  // ADMIN GAME MANAGEMENT
  // -------------------------------------------------------------------------

  app.patch('/api/admin/games/:slug', async (req: Request, res: Response) => {
    const admin = await getAdminIdentity(req);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Administrator access required.' });
    const parsed = adminOverrideSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid update payload.' });
    const store = getGameStore();
    const customIdx = store.customGames.findIndex((g) => g.slug === req.params.slug);
    if (customIdx >= 0) {
      store.customGames[customIdx] = { ...store.customGames[customIdx], ...parsed.data };
    } else {
      store.gameOverrides[req.params.slug] = {
        ...(store.gameOverrides[req.params.slug] || {}),
        ...parsed.data,
      };
    }
    persistGameStore();
    return res.json({ ok: true });
  });

  app.post('/api/admin/games', async (req: Request, res: Response) => {
    const admin = await getAdminIdentity(req);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Administrator access required.' });
    const parsed = adminNewGameSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid game payload.' });
    const d = parsed.data;
    const slug = `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;
    const newGame: ArenaGameDef = {
      slug,
      number: getAllGamesMerged().length + 1,
      title: d.title,
      domain: d.domain,
      engineType: 'scenario_sim' as GameEngineType,
      tagline: d.tagline,
      description: d.description,
      skillsTaught: d.skillsTaught,
      relatedRoleSlugs: [],
      baseXp: d.baseXp,
      baseCoins: Math.round(d.baseXp * 0.4),
      isPublished: true,
      isCyberSimulation: d.domain === 'Cybersecurity',
      accentFrom: 'from-violet-600/35',
      accentTo: 'to-cyan-900/40',
      isCustom: true,
      challenges: [
        {
          id: `cc_${Date.now()}`,
          roundNumber: 1,
          difficulty: 'Beginner',
          title: d.challengeTitle,
          briefing: d.briefing,
          hint: d.hint,
          explanation: d.explanation,
          xpReward: d.baseXp,
          coinsReward: Math.round(d.baseXp * 0.4),
          decisionOptions: [
            { id: 'optA', label: d.optionA, detail: 'Option A' },
            { id: 'optB', label: d.optionB, detail: 'Option B' },
            { id: 'optC', label: d.optionC, detail: 'Option C' },
          ],
          correctOptionId: d.correctOptionId,
        },
      ],
    };
    const store = getGameStore();
    store.customGames.push(newGame);
    persistGameStore();
    return res.status(201).json({ game: getPublicGameSummary(newGame) });
  });
}
