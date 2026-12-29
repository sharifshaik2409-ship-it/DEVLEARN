import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { ArenaAttemptRecord, ArenaGameDef, ArenaPlayerProfile } from '../src/types/gameArena';

export interface StoredPlayerAccount {
  playerId: string;
  usernameKey: string; // normalized lowercase key for uniqueness
  displayName: string; // original casing shown in leaderboard
  passwordHash: string; // salt:scryptHex (never plaintext)
  createdAt: string;
  lastLoginAt: string;
}

export interface StoredPlayerSession {
  tokenHash: string; // SHA-256 of bearer token
  playerId: string;
  displayName: string;
  createdAt: string;
  expiresAt: number;
}

interface GameStoreData {
  accounts: Record<string, StoredPlayerAccount>; // keyed by usernameKey
  sessions: Record<string, StoredPlayerSession>; // keyed by tokenHash
  profiles: Record<string, ArenaPlayerProfile>; // keyed by playerId
  attempts: ArenaAttemptRecord[];
  usedAttemptTokens: Record<string, boolean>;
  customGames: ArenaGameDef[];
  gameOverrides: Record<string, { isPublished?: boolean; baseXp?: number; description?: string }>;
  dailyChallengeOverride?: {
    date: string;
    gameSlug: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    bonusXp: number;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'devlearn-game-arena-store.json');

let memoryStore: GameStoreData | null = null;

function createEmptyStore(): GameStoreData {
  return {
    accounts: {},
    sessions: {},
    profiles: {},
    attempts: [],
    usedAttemptTokens: {},
    customGames: [],
    gameOverrides: {},
  };
}

export function normalizePlayerUsername(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(keyHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function issuePlayerSession(account: StoredPlayerAccount): {
  token: string;
  expiresAt: number;
} {
  const store = getGameStore();
  const token = `dlg_${crypto.randomBytes(32).toString('base64url')}`;
  const tokenHash = hashSessionToken(token);
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  store.sessions[tokenHash] = {
    tokenHash,
    playerId: account.playerId,
    displayName: account.displayName,
    createdAt: new Date().toISOString(),
    expiresAt,
  };
  persistGameStore();
  return { token, expiresAt };
}

export function resolvePlayerSession(rawToken: string): StoredPlayerSession | null {
  if (!rawToken || !rawToken.startsWith('dlg_') || rawToken.length < 24) return null;
  const store = getGameStore();
  const tokenHash = hashSessionToken(rawToken);
  const session = store.sessions[tokenHash];
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    delete store.sessions[tokenHash];
    persistGameStore();
    return null;
  }
  return session;
}

export function revokePlayerSession(rawToken: string): void {
  if (!rawToken) return;
  const store = getGameStore();
  const tokenHash = hashSessionToken(rawToken);
  if (store.sessions[tokenHash]) {
    delete store.sessions[tokenHash];
    persistGameStore();
  }
}

export function getGameStore(): GameStoreData {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<GameStoreData>;
      memoryStore = {
        accounts: parsed.accounts || {},
        sessions: parsed.sessions || {},
        profiles: parsed.profiles || {},
        attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
        usedAttemptTokens: parsed.usedAttemptTokens || {},
        customGames: Array.isArray(parsed.customGames) ? parsed.customGames : [],
        gameOverrides: parsed.gameOverrides || {},
        dailyChallengeOverride: parsed.dailyChallengeOverride,
      };
      return memoryStore;
    }
  } catch {
    // Fallback
  }
  memoryStore = createEmptyStore();
  return memoryStore;
}

export function persistGameStore(): void {
  const store = getGameStore();
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // non-fatal
  }
}

export function getOrCreatePlayerProfile(
  ownerId: string,
  displayName: string,
  opts?: { usernameKey?: string; isRegisteredPlayer?: boolean }
): ArenaPlayerProfile {
  const store = getGameStore();
  if (!store.profiles[ownerId]) {
    store.profiles[ownerId] = {
      ownerId,
      displayName: displayName || 'Player',
      usernameKey: opts?.usernameKey,
      isRegisteredPlayer: Boolean(opts?.isRegisteredPlayer),
      avatarKey: 'neon-fox',
      xp: 0,
      level: 1,
      coins: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastPlayedDate: null,
      badges: [],
      domainXp: {},
      completedGameSlugs: [],
      participatedGameSlugs: [],
      clearedChallengeIds: [],
      updatedAt: new Date().toISOString(),
    };
    persistGameStore();
  } else {
    const p = store.profiles[ownerId];
    let dirty = false;
    if (displayName && displayName !== 'Student' && displayName !== 'Learner' && p.displayName !== displayName) {
      p.displayName = displayName;
      dirty = true;
    }
    if (opts?.isRegisteredPlayer && !p.isRegisteredPlayer) {
      p.isRegisteredPlayer = true;
      dirty = true;
    }
    if (opts?.usernameKey && !p.usernameKey) {
      p.usernameKey = opts.usernameKey;
      dirty = true;
    }
    if (!p.participatedGameSlugs) {
      p.participatedGameSlugs = [];
      dirty = true;
    }
    if (!p.clearedChallengeIds) {
      p.clearedChallengeIds = [];
      dirty = true;
    }
    if (dirty) persistGameStore();
  }
  return store.profiles[ownerId];
}
