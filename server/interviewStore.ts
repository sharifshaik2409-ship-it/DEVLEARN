import fs from 'fs';
import path from 'path';
import type { InterviewSessionRecord } from '../src/types/interviewStudio';

interface InterviewStoreData {
  sessionsByOwner: Record<string, Record<string, InterviewSessionRecord>>;
  customQuestions: Array<{
    id: string;
    category: string;
    stageKey: string;
    difficulty: string;
    questionText: string;
    hintText?: string;
    evaluationFocus: string[];
  }>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'devlearn-interviews-store.json');

let memoryStore: InterviewStoreData | null = null;

function createEmptyStore(): InterviewStoreData {
  return {
    sessionsByOwner: {},
    customQuestions: [],
  };
}

export function getInterviewStore(): InterviewStoreData {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<InterviewStoreData>;
      memoryStore = {
        sessionsByOwner: parsed.sessionsByOwner || {},
        customQuestions: parsed.customQuestions || [],
      };
      return memoryStore;
    }
  } catch {
    // Fallback to empty store
  }
  memoryStore = createEmptyStore();
  return memoryStore;
}

export function persistInterviewStore(): void {
  const store = getInterviewStore();
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // non-fatal disk error
  }
}

export function saveInterviewSession(session: InterviewSessionRecord): InterviewSessionRecord {
  const store = getInterviewStore();
  if (!store.sessionsByOwner[session.ownerId]) {
    store.sessionsByOwner[session.ownerId] = {};
  }
  store.sessionsByOwner[session.ownerId][session.id] = session;
  persistInterviewStore();
  return session;
}

export function getOwnerSessions(ownerId: string): InterviewSessionRecord[] {
  const store = getInterviewStore();
  const map = store.sessionsByOwner[ownerId] || {};
  return Object.values(map).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function getSessionById(ownerId: string, sessionId: string): InterviewSessionRecord | null {
  const store = getInterviewStore();
  return store.sessionsByOwner[ownerId]?.[sessionId] || null;
}

export function deleteOwnerSession(ownerId: string, sessionId: string): boolean {
  const store = getInterviewStore();
  const map = store.sessionsByOwner[ownerId];
  if (!map || !map[sessionId]) return false;
  delete map[sessionId];
  persistInterviewStore();
  return true;
}
