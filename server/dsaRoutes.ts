import fs from 'fs';
import path from 'path';
import type { Express, Request, Response } from 'express';
import { z } from 'zod';
import { DSA_CURRICULUM, DSA_TOTAL_TARGET_PROBLEMS } from '../src/data/dsaCurriculum';
import { DSA_PROBLEMS } from '../src/data/dsaProblemBank';

interface DsaUserProgress {
  completedTopics: string[];
  inProgressTopics: string[];
  lastTopicSlug: string | null;
  practiceMinutes: number;
  streakDays: number;
  lastActiveDate: string | null;
  solvedEasy: number;
  solvedMedium: number;
  solvedHard: number;
  solvedSlugs: string[];
  bestQuizScore: number;
  bookmarkedSlugs: string[];
  recentSubmissions: Array<{ id: string; title: string; status: string; difficulty: string; at: string }>;
}

interface DsaStore {
  byUser: Record<string, DsaUserProgress>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'devlearn-dsa-store.json');
let mem: DsaStore | null = null;

function loadStore(): DsaStore {
  if (mem) return mem;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<DsaStore>;
      mem = { byUser: parsed.byUser || {} };
      return mem;
    }
  } catch {
    // fallback
  }
  mem = { byUser: {} };
  return mem;
}

function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(loadStore(), null, 2), 'utf8');
  } catch {
    // non-fatal
  }
}

function touchStreak(p: DsaUserProgress) {
  const today = new Date().toISOString().slice(0, 10);
  if (p.lastActiveDate !== today) {
    const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    p.streakDays = p.lastActiveDate === yest ? p.streakDays + 1 : 1;
    p.lastActiveDate = today;
  }
}

function getOrCreateUser(uid: string): DsaUserProgress {
  const s = loadStore();
  if (!s.byUser[uid]) {
    s.byUser[uid] = {
      completedTopics: [],
      inProgressTopics: [],
      lastTopicSlug: null,
      practiceMinutes: 0,
      streakDays: 0,
      lastActiveDate: null,
      solvedEasy: 0,
      solvedMedium: 0,
      solvedHard: 0,
      solvedSlugs: [],
      bestQuizScore: 0,
      bookmarkedSlugs: [],
      recentSubmissions: [],
    };
  }
  // Backfill new fields on older saved records seamlessly
  const u = s.byUser[uid];
  if (!Array.isArray(u.solvedSlugs)) u.solvedSlugs = [];
  if (typeof u.bestQuizScore !== 'number') u.bestQuizScore = 0;
  return u;
}

const progressSchema = z.object({
  topicSlug: z.string().min(2).max(80),
  action: z.enum(['start', 'toggle_complete']),
});

const problemActionSchema = z.object({
  problemSlug: z.string().min(2).max(100),
  action: z.enum(['toggle_bookmark', 'submit']),
  status: z.enum(['Accepted', 'Attempted']).optional(),
});

const quizScoreSchema = z.object({
  score: z.number().int().min(0).max(50),
  total: z.number().int().min(1).max(50),
});

export function registerDsaRoutes(
  app: Express,
  opts: {
    tryVerifyFirebase: (req: Request) => Promise<{ uid: string } | null>;
  }
) {
  const getUserId = async (req: Request): Promise<string> => {
    const fb = await opts.tryVerifyFirebase(req);
    if (fb?.uid) return fb.uid;
    const raw = typeof req.headers['x-devlearn-student-id'] === 'string' ? req.headers['x-devlearn-student-id'].trim() : '';
    return raw && /^[a-zA-Z0-9_-]{4,80}$/.test(raw) ? `stu_${raw}` : 'stu_guest_default';
  };

  app.get('/api/dsa/overview', async (req: Request, res: Response) => {
    const uid = await getUserId(req);
    const p = getOrCreateUser(uid);
    const nextTopic =
      DSA_CURRICULUM.find(
        (t) =>
          !p.completedTopics.includes(t.slug) &&
          t.prerequisites.every((pre) => p.completedTopics.includes(pre))
      ) || DSA_CURRICULUM[0];

    const weakTopics = DSA_CURRICULUM.filter(
      (t) => p.inProgressTopics.includes(t.slug) && !p.completedTopics.includes(t.slug)
    )
      .slice(0, 3)
      .map((t) => ({ slug: t.slug, title: t.title }));

    const completionPct = Math.round((p.completedTopics.length / DSA_CURRICULUM.length) * 100);

    return res.json({
      totalModules: DSA_CURRICULUM.length,
      totalTargetProblems: DSA_TOTAL_TARGET_PROBLEMS,
      curatedInteractiveProblems: DSA_PROBLEMS.length,
      completionPct,
      progress: p,
      recommendedNextTopic: { slug: nextTopic.slug, title: nextTopic.title, moduleNumber: nextTopic.moduleNumber },
      weakTopics,
      dailyChallenge: {
        title: 'Two Sum (Hash Map Lookup & Test Runner)',
        topicSlug: 'hashing',
        difficulty: 'Easy',
        status: 'Ready in Problem Bank',
      },
      weeklyChallenge: {
        title: 'Koko Eating Bananas (Binary Search on Answer)',
        topicSlug: 'binary-search',
        difficulty: 'Medium',
        status: 'Ready in Problem Bank',
      },
    });
  });

  app.post('/api/dsa/progress', async (req: Request, res: Response) => {
    const parsed = progressSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid topic progress request.' });
    const topic = DSA_CURRICULUM.find((t) => t.slug === parsed.data.topicSlug);
    if (!topic) return res.status(404).json({ error: 'Topic not found.' });

    const uid = await getUserId(req);
    const p = getOrCreateUser(uid);

    p.lastTopicSlug = topic.slug;
    if (parsed.data.action === 'start') {
      if (!p.inProgressTopics.includes(topic.slug) && !p.completedTopics.includes(topic.slug)) {
        p.inProgressTopics.push(topic.slug);
      }
    } else {
      if (p.completedTopics.includes(topic.slug)) {
        p.completedTopics = p.completedTopics.filter((s) => s !== topic.slug);
      } else {
        p.completedTopics.push(topic.slug);
        p.inProgressTopics = p.inProgressTopics.filter((s) => s !== topic.slug);
        p.practiceMinutes += 10;
      }
    }

    touchStreak(p);
    saveStore();
    return res.json({ ok: true, progress: p });
  });

  app.post('/api/dsa/problem-action', async (req: Request, res: Response) => {
    const parsed = problemActionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid problem action.' });
    const prob = DSA_PROBLEMS.find((x) => x.slug === parsed.data.problemSlug);
    if (!prob) return res.status(404).json({ error: 'Problem not found.' });

    const uid = await getUserId(req);
    const p = getOrCreateUser(uid);

    if (parsed.data.action === 'toggle_bookmark') {
      if (p.bookmarkedSlugs.includes(prob.slug)) {
        p.bookmarkedSlugs = p.bookmarkedSlugs.filter((s) => s !== prob.slug);
      } else {
        p.bookmarkedSlugs.push(prob.slug);
      }
    } else {
      const status = parsed.data.status || 'Accepted';
      p.recentSubmissions.unshift({
        id: `${prob.slug}-${Date.now()}`,
        title: prob.title,
        status,
        difficulty: prob.difficulty,
        at: new Date().toISOString(),
      });
      p.recentSubmissions = p.recentSubmissions.slice(0, 25);
      p.practiceMinutes += 5;

      if (status === 'Accepted' && !p.solvedSlugs.includes(prob.slug)) {
        p.solvedSlugs.push(prob.slug);
        if (prob.difficulty === 'Easy') p.solvedEasy += 1;
        else if (prob.difficulty === 'Medium') p.solvedMedium += 1;
        else p.solvedHard += 1;
      }
      touchStreak(p);
    }

    saveStore();
    return res.json({ ok: true, progress: p });
  });

  app.post('/api/dsa/quiz-score', async (req: Request, res: Response) => {
    const parsed = quizScoreSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid quiz score payload.' });

    const uid = await getUserId(req);
    const p = getOrCreateUser(uid);
    if (parsed.data.score > p.bestQuizScore) {
      p.bestQuizScore = parsed.data.score;
    }
    p.practiceMinutes += 8;
    touchStreak(p);
    saveStore();
    return res.json({ ok: true, bestQuizScore: p.bestQuizScore });
  });
}
