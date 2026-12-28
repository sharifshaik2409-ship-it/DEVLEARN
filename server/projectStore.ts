import fs from 'fs';
import path from 'path';
import type {
  AcceleratorProject,
  AcceleratorRoleDef,
  FlowchartNodeStatus,
  ProjectMentorMessage,
  ProjectStageKey,
  StudentProjectState,
} from '../src/types/projectAccelerator';

export interface ProjectStoreData {
  customDomains: string[];
  customIndustries: string[];
  customRoles: AcceleratorRoleDef[];
  customProjects: AcceleratorProject[];
  studentStates: Record<string, Record<string, StudentProjectState>>;
  recommendationsCache: Record<string, { roleSlug: string; projectIds: string[]; readinessAvg: number; updatedAt: string }>;
  mentorHistory: Record<string, Record<string, ProjectMentorMessage[]>>;
}

const DEFAULT_STORE: ProjectStoreData = {
  customDomains: [],
  customIndustries: [],
  customRoles: [],
  customProjects: [],
  studentStates: {},
  recommendationsCache: {},
  mentorHistory: {},
};

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'devlearn-projects-store.json');

let cachedStore: ProjectStoreData | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getProjectStore(): ProjectStoreData {
  if (cachedStore) return cachedStore;
  ensureDir();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ProjectStoreData>;
      cachedStore = {
        customDomains: Array.isArray(parsed.customDomains) ? parsed.customDomains : [],
        customIndustries: Array.isArray(parsed.customIndustries) ? parsed.customIndustries : [],
        customRoles: Array.isArray(parsed.customRoles) ? parsed.customRoles : [],
        customProjects: Array.isArray(parsed.customProjects) ? parsed.customProjects : [],
        studentStates: parsed.studentStates && typeof parsed.studentStates === 'object' ? parsed.studentStates : {},
        recommendationsCache:
          parsed.recommendationsCache && typeof parsed.recommendationsCache === 'object'
            ? parsed.recommendationsCache
            : {},
        mentorHistory: parsed.mentorHistory && typeof parsed.mentorHistory === 'object' ? parsed.mentorHistory : {},
      };
      return cachedStore;
    } catch {
      // Fallback to fresh structure if file is malformed
    }
  }
  cachedStore = structuredClone(DEFAULT_STORE);
  return cachedStore;
}

export function persistProjectStore(): void {
  if (!cachedStore) return;
  ensureDir();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(cachedStore, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function upsertStudentProjectState(
  userId: string,
  projectId: string,
  patch: Partial<{
    status: StudentProjectState['status'];
    currentStageKey: ProjectStageKey;
    nodeStates: Record<string, FlowchartNodeStatus>;
    nodeNotes: Record<string, string>;
    bookmarked: boolean;
    githubUrl: string;
    liveUrl: string;
    readmeNotes: string;
    checklistDone: string[];
  }>
): StudentProjectState {
  const store = getProjectStore();
  if (!store.studentStates[userId]) store.studentStates[userId] = {};
  const existing: StudentProjectState = store.studentStates[userId][projectId] || {
    projectId,
    status: 'not_started',
    currentStageKey: 'understand',
    nodeStates: {},
    nodeNotes: {},
    bookmarked: false,
    githubUrl: '',
    liveUrl: '',
    readmeNotes: '',
    checklistDone: [],
    updatedAt: new Date().toISOString(),
  };

  const next: StudentProjectState = {
    ...existing,
    ...patch,
    projectId,
    nodeStates: patch.nodeStates ? { ...patch.nodeStates } : existing.nodeStates,
    nodeNotes: patch.nodeNotes ? { ...patch.nodeNotes } : existing.nodeNotes,
    checklistDone: patch.checklistDone ? [...new Set(patch.checklistDone)] : existing.checklistDone,
    updatedAt: new Date().toISOString(),
  };
  store.studentStates[userId][projectId] = next;
  persistProjectStore();
  return next;
}

export function resetStudentProjectState(userId: string, projectId: string): StudentProjectState {
  return upsertStudentProjectState(userId, projectId, {
    status: 'not_started',
    currentStageKey: 'understand',
    nodeStates: {
      start: 'completed',
      select_role: 'completed',
      analyze_skills: 'completed',
      recommend_5: 'completed',
      choose_project: 'current',
    },
    nodeNotes: {},
    checklistDone: [],
  });
}

export function appendMentorMessage(
  userId: string,
  projectId: string,
  msg: Omit<ProjectMentorMessage, 'id' | 'createdAt'>
): ProjectMentorMessage {
  const store = getProjectStore();
  if (!store.mentorHistory[userId]) store.mentorHistory[userId] = {};
  if (!store.mentorHistory[userId][projectId]) store.mentorHistory[userId][projectId] = [];
  const full: ProjectMentorMessage = {
    ...msg,
    id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  store.mentorHistory[userId][projectId].push(full);
  // Cap per-project history to last 40 messages to keep file compact
  if (store.mentorHistory[userId][projectId].length > 40) {
    store.mentorHistory[userId][projectId] = store.mentorHistory[userId][projectId].slice(-40);
  }
  persistProjectStore();
  return full;
}
