import fs from 'fs';
import path from 'path';
import type { Express, Request, Response } from 'express';
import { z } from 'zod';
import {
  auditMcqBank,
  seededShuffle,
  shuffleOptionsKeepingKey,
  type UnifiedMcqItem,
} from '../src/lib/mcqQuality';
import { APTITUDE_500_BANK, APTITUDE_TOPICS } from './examBanks/aptitude500';
import { VERBAL_500_BANK, VERBAL_TOPICS } from './examBanks/verbal500';
import {
  INTERVIEW_MCQ_DOMAINS,
  buildInterviewRoundMcqs,
} from './examBanks/interviewMcqBank';

export type ExamKind =
  | 'aptitude_50'
  | 'verbal_30'
  | 'interview_r1'
  | 'interview_r2'
  | 'interview_r3';

interface StoredExamSession {
  id: string;
  ownerId: string;
  examKind: ExamKind;
  title: string;
  domain: string;
  course: string;
  role: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  startedAt: string;
  submittedAt?: string;
  status: 'active' | 'submitted';
  timeTakenSeconds: number;
  questions: UnifiedMcqItem[]; // Server keeps full answer key; stripped on active GET/POST
  selectedAnswers: Record<string, number>;
  result?: {
    total: number;
    correct: number;
    incorrect: number;
    unanswered: number;
    percentage: number;
    performanceLevel: string;
    timeTakenSeconds: number;
    topicBreakdown: Array<{ topic: string; correct: number; total: number; pct: number }>;
  };
}

interface ExamStoreShape {
  sessions: Record<string, StoredExamSession>;
  exposureByOwner: Record<string, string[]>;
  lastSequenceByOwner: Record<string, Record<string, string>>;
}

const STORE_PATH = path.resolve(process.cwd(), 'server', 'exam_store.json');

function loadStore(): ExamStoreShape {
  try {
    if (fs.existsSync(STORE_PATH)) {
      return JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as ExamStoreShape;
    }
  } catch {
    // ignore corrupt local file
  }
  return { sessions: {}, exposureByOwner: {}, lastSequenceByOwner: {} };
}

function saveStore(store: ExamStoreShape) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store), 'utf-8');
  } catch {
    // non-fatal on read-only fs
  }
}

const startExamSchema = z.object({
  examKind: z.enum(['aptitude_50', 'verbal_30', 'interview_r1', 'interview_r2', 'interview_r3']),
  domain: z.string().max(80).optional().default('Software Engineering'),
  course: z.string().max(100).optional().default('Computer Science'),
  role: z.string().max(100).optional().default('Software Engineer'),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional().default('Intermediate'),
});

const submitExamSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
  timeTakenSeconds: z.number().min(0).max(28800).default(0),
});

function pickAptitude50(ownerId: string, store: ExamStoreShape, seed: string): UnifiedMcqItem[] {
  const seen = new Set(store.exposureByOwner[ownerId] || []);
  const byTopic = new Map<string, UnifiedMcqItem[]>();
  for (const q of APTITUDE_500_BANK) {
    const list = byTopic.get(q.topic) || [];
    list.push(q);
    byTopic.set(q.topic, list);
  }
  const picked: UnifiedMcqItem[] = [];
  // 2 questions per topic across all 25 topics = 50 perfectly balanced questions!
  for (const topic of APTITUDE_TOPICS) {
    const pool = byTopic.get(topic) || [];
    const unseen = seededShuffle(pool.filter((q) => !seen.has(q.id)), `${seed}:${topic}:u`);
    const seenPool = seededShuffle(pool.filter((q) => seen.has(q.id)), `${seed}:${topic}:s`);
    const ordered = [...unseen, ...seenPool];
    for (let i = 0; i < 2 && i < ordered.length; i++) {
      picked.push(shuffleOptionsKeepingKey(ordered[i], `${seed}:${ordered[i].id}`));
    }
  }
  return seededShuffle(picked, `${seed}:final`);
}

function pickVerbal30(ownerId: string, store: ExamStoreShape, seed: string): UnifiedMcqItem[] {
  const seen = new Set(store.exposureByOwner[ownerId] || []);
  const byTopic = new Map<string, UnifiedMcqItem[]>();
  for (const q of VERBAL_500_BANK) {
    const list = byTopic.get(q.topic) || [];
    list.push(q);
    byTopic.set(q.topic, list);
  }
  const topicOrder = seededShuffle([...VERBAL_TOPICS], `${seed}:topics`);
  const topicCounts: Record<string, number> = {};
  const picked: UnifiedMcqItem[] = [];
  const usedIds = new Set<string>();

  // Pass 1: 1 from each of the 20 topics (guarantees maximum diversity!)
  for (const topic of topicOrder) {
    const pool = byTopic.get(topic) || [];
    const unseen = seededShuffle(pool.filter((q) => !seen.has(q.id)), `${seed}:${topic}:u`);
    const seenPool = seededShuffle(pool.filter((q) => seen.has(q.id)), `${seed}:${topic}:s`);
    const candidate = [...unseen, ...seenPool][0];
    if (candidate) {
      picked.push(shuffleOptionsKeepingKey(candidate, `${seed}:${candidate.id}`));
      usedIds.add(candidate.id);
      topicCounts[topic] = (topicCounts[topic] || 0) + 1;
    }
  }

  // Pass 2: fill remaining 10 while strictly enforcing MAX 3 questions per topic
  const remainingPool = seededShuffle(
    VERBAL_500_BANK.filter((q) => !usedIds.has(q.id)),
    `${seed}:rest`
  );
  const prioritized = [
    ...remainingPool.filter((q) => !seen.has(q.id)),
    ...remainingPool.filter((q) => seen.has(q.id)),
  ];
  for (const q of prioritized) {
    if (picked.length >= 30) break;
    if ((topicCounts[q.topic] || 0) >= 3) continue;
    picked.push(shuffleOptionsKeepingKey(q, `${seed}:${q.id}`));
    usedIds.add(q.id);
    topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1;
  }

  return seededShuffle(picked, `${seed}:final`);
}

function stripAnswers(questions: UnifiedMcqItem[]) {
  return questions.map(({ id, question, topic, subtopic, difficulty, options }) => ({
    id,
    question,
    topic,
    subtopic,
    difficulty,
    options,
  }));
}

function performanceLabel(pct: number): string {
  if (pct >= 90) return 'Outstanding';
  if (pct >= 75) return 'Strong / Placement Ready';
  if (pct >= 55) return 'Good Progress';
  if (pct >= 35) return 'Needs Targeted Revision';
  return 'Foundational Practice Needed';
}

export function registerExamRoutes(
  app: Express,
  opts: {
    tryVerifyFirebase: (req: Request) => Promise<{ uid: string; email?: string; emailVerified?: boolean } | null>;
  }
) {
  const getOwnerId = async (req: Request): Promise<string> => {
    const fb = await opts.tryVerifyFirebase(req);
    if (fb) return fb.uid;
    const raw = typeof req.headers['x-devlearn-student-id'] === 'string' ? req.headers['x-devlearn-student-id'].trim() : '';
    return raw && /^[a-zA-Z0-9_-]{8,80}$/.test(raw) ? `stu_${raw}` : 'stu_guest_default';
  };

  app.get('/api/exam-center/meta', async (req: Request, res: Response) => {
    const ownerId = await getOwnerId(req);
    const store = loadStore();
    const seenIds = store.exposureByOwner[ownerId] || [];
    const userHistory = Object.values(store.sessions)
      .filter((s) => s.ownerId === ownerId && s.status === 'submitted')
      .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
      .slice(0, 20)
      .map((s) => ({
        id: s.id,
        examKind: s.examKind,
        title: s.title,
        domain: s.domain,
        submittedAt: s.submittedAt,
        result: s.result,
      }));

    return res.json({
      counts: {
        aptitudeBank: APTITUDE_500_BANK.length,
        aptitudeTopics: APTITUDE_TOPICS.length,
        verbalBank: VERBAL_500_BANK.length,
        verbalTopics: VERBAL_TOPICS.length,
        interviewRoundCounts: { round1: 30, round2: 50, round3: 100 },
      },
      domains: INTERVIEW_MCQ_DOMAINS,
      aptitudeTopics: APTITUDE_TOPICS,
      verbalTopics: VERBAL_TOPICS,
      qualityReports: {
        aptitude: auditMcqBank(APTITUDE_500_BANK),
        verbal: auditMcqBank(VERBAL_500_BANK),
        sampleInterviewR1: auditMcqBank(buildInterviewRoundMcqs('Software Engineering', 1)),
      },
      seenQuestionCount: seenIds.length,
      history: userHistory,
    });
  });

  app.post('/api/exam-center/start', async (req: Request, res: Response) => {
    const parsed = startExamSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid exam configuration.' });
    }
    const ownerId = await getOwnerId(req);
    const store = loadStore();
    const { examKind, domain, course, role, difficulty } = parsed.data;
    let seed = `${ownerId}:${examKind}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;

    let questions: UnifiedMcqItem[] = [];
    let title = '';
    if (examKind === 'aptitude_50') {
      title = 'Aptitude Exam (50 Questions · Balanced 25 Topics)';
      questions = pickAptitude50(ownerId, store, seed);
      const lastSeq = store.lastSequenceByOwner[ownerId]?.[examKind];
      if (lastSeq && lastSeq === questions.map((q) => q.id).join(',')) {
        seed += '_retry';
        questions = pickAptitude50(ownerId, store, seed);
      }
    } else if (examKind === 'verbal_30') {
      title = 'Verbal Ability Exam (30 Questions · Max 3/Topic)';
      questions = pickVerbal30(ownerId, store, seed);
      const lastSeq = store.lastSequenceByOwner[ownerId]?.[examKind];
      if (lastSeq && lastSeq === questions.map((q) => q.id).join(',')) {
        seed += '_retry';
        questions = pickVerbal30(ownerId, store, seed);
      }
    } else {
      const roundNum: 1 | 2 | 3 = examKind === 'interview_r1' ? 1 : examKind === 'interview_r2' ? 2 : 3;
      title =
        roundNum === 1
          ? `Round 1: Course-Based Interview (${course} · 30 MCQs)`
          : roundNum === 2
          ? `Round 2: Real Interview Questions (${role} · 50 MCQs)`
          : `Round 3: Domain-Based Interview (${domain} · 100 MCQs)`;
      questions = seededShuffle(
        buildInterviewRoundMcqs(domain, roundNum, difficulty).map((q) =>
          shuffleOptionsKeepingKey(q, `${seed}:${q.id}`)
        ),
        seed
      );
    }

    const session: StoredExamSession = {
      id: `ex_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId,
      examKind,
      title,
      domain,
      course,
      role,
      difficulty,
      startedAt: new Date().toISOString(),
      status: 'active',
      timeTakenSeconds: 0,
      questions,
      selectedAnswers: {},
    };

    store.sessions[session.id] = session;
    store.lastSequenceByOwner[ownerId] = {
      ...(store.lastSequenceByOwner[ownerId] || {}),
      [examKind]: questions.map((q) => q.id).join(','),
    };
    saveStore(store);

    // Strictly hide correctIndex and explanation while active!
    return res.status(201).json({
      exam: {
        id: session.id,
        examKind: session.examKind,
        title: session.title,
        domain: session.domain,
        course: session.course,
        role: session.role,
        difficulty: session.difficulty,
        startedAt: session.startedAt,
        status: session.status,
        totalQuestions: session.questions.length,
        questions: stripAnswers(session.questions),
      },
    });
  });

  app.post('/api/exam-center/:examId/submit', async (req: Request, res: Response) => {
    const parsed = submitExamSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid exam submission payload.' });
    }
    const ownerId = await getOwnerId(req);
    const store = loadStore();
    const session = store.sessions[req.params.examId];
    if (!session || session.ownerId !== ownerId) {
      return res.status(404).json({ error: 'Exam session not found.' });
    }
    // Prevent accidental duplicate submissions
    if (session.status === 'submitted' && session.result) {
      return res.json({
        deduped: true,
        result: session.result,
        reviewQuestions: session.questions,
        selectedAnswers: session.selectedAnswers,
        title: session.title,
        examKind: session.examKind,
      });
    }

    const answers = parsed.data.answers;
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    const topicStats = new Map<string, { correct: number; total: number }>();

    for (const q of session.questions) {
      const st = topicStats.get(q.topic) || { correct: 0, total: 0 };
      st.total += 1;
      const picked = answers[q.id];
      if (typeof picked !== 'number') {
        unanswered += 1;
      } else if (picked === q.correctIndex) {
        correct += 1;
        st.correct += 1;
      } else {
        incorrect += 1;
      }
      topicStats.set(q.topic, st);
    }

    const total = session.questions.length;
    const percentage = total ? Math.round((correct / total) * 100) : 0;
    const topicBreakdown = Array.from(topicStats.entries())
      .map(([topic, st]) => ({
        topic,
        correct: st.correct,
        total: st.total,
        pct: Math.round((st.correct / st.total) * 100),
      }))
      .sort((a, b) => a.pct - b.pct);

    session.selectedAnswers = answers;
    session.timeTakenSeconds = Math.round(parsed.data.timeTakenSeconds);
    session.submittedAt = new Date().toISOString();
    session.status = 'submitted';
    session.result = {
      total,
      correct,
      incorrect,
      unanswered,
      percentage,
      performanceLevel: performanceLabel(percentage),
      timeTakenSeconds: session.timeTakenSeconds,
      topicBreakdown,
    };

    const existingSeen = new Set(store.exposureByOwner[ownerId] || []);
    for (const q of session.questions) existingSeen.add(q.id);
    store.exposureByOwner[ownerId] = Array.from(existingSeen).slice(-2500);
    saveStore(store);

    return res.json({
      result: session.result,
      reviewQuestions: session.questions,
      selectedAnswers: session.selectedAnswers,
      title: session.title,
      examKind: session.examKind,
    });
  });

  app.get('/api/exam-center/:examId/review', async (req: Request, res: Response) => {
    const ownerId = await getOwnerId(req);
    const store = loadStore();
    const session = store.sessions[req.params.examId];
    if (!session || session.ownerId !== ownerId) {
      return res.status(404).json({ error: 'Exam record not found.' });
    }
    if (session.status !== 'submitted' || !session.result) {
      return res.status(403).json({ error: 'Submit the exam first to unlock Visual Answer Explanations.' });
    }
    return res.json({
      result: session.result,
      reviewQuestions: session.questions,
      selectedAnswers: session.selectedAnswers,
      title: session.title,
      examKind: session.examKind,
    });
  });
}
