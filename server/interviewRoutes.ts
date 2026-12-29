import type { Express, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import type { GoogleGenAI } from '@google/genai';
import {
  INTERVIEW_CATEGORIES,
  INTERVIEW_MODES,
  INTERVIEW_STAGES,
  type AnswerAnalysis,
  type InterviewCategory,
  type InterviewDifficulty,
  type InterviewDuration,
  type InterviewFeedbackReport,
  type InterviewLanguage,
  type InterviewMode,
  type InterviewQuestionReview,
  type InterviewSessionRecord,
  type InterviewStageKey,
  type InterviewStyle,
} from '../src/types/interviewStudio';
import {
  getExpectedConceptsForQuestion,
  pickCuratedStageQuestion,
  pickOpeningQuestion,
} from '../src/data/interviewQuestionBank';
import { ACCELERATOR_PROJECTS } from '../src/data/projectAcceleratorCatalog';
import { getProjectStore } from './projectStore';
import {
  deleteOwnerSession,
  getOwnerSessions,
  getSessionById,
  saveInterviewSession,
} from './interviewStore';
import { runManagedGeminiInteraction } from './aiManager';

const interviewLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 24,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many interview requests. Please pause briefly and continue.' },
});

const startSchema = z.object({
  roleSlug: z.string().min(2).max(80),
  roleName: z.string().min(2).max(100),
  experienceLevel: z.string().min(2).max(60),
  category: z.enum(INTERVIEW_CATEGORIES as [InterviewCategory, ...InterviewCategory[]]),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  language: z.enum(['English', 'Telugu', 'Hindi']),
  interviewStyle: z.enum(['Friendly & Encouraging', 'Balanced Professional', 'Strict Technical Bar']),
  interviewMode: z.enum([
    'Practice Mode',
    'Real Interview Mode',
    'Technical Round',
    'HR Round',
    'Project Review Round',
    'Final Placement Simulation',
  ]),
  durationMinutes: z.union([z.literal(20), z.literal(30), z.literal(45), z.literal(60)]),
  companyPattern: z.string().max(160).optional(),
  useStudentProjects: z.boolean().default(false),
  permittedProjectIds: z.array(z.string().max(120)).max(12).default([]),
});

const turnSchema = z.object({
  answerTranscript: z.string().min(1).max(6000),
  inputMode: z.enum(['voice', 'text']).default('text'),
  elapsedSeconds: z.number().min(0).max(14400),
  sessionNotes: z.string().max(3000).optional(),
  clientTurnToken: z.string().min(4).max(80).optional(),
});

const INTERVIEWER_SYSTEM_PROMPT = `DEVLEARN AI Interviewer (Priya). Conduct a realistic, fair interview.
Ask ONE question per turn, tailored to the candidate's previous answer and stage.
Never repeat questions or reveal answers in Real Interview Mode.
Never fabricate candidate experience or judge accent/gender/background.
Keep replies concise (1 short reaction sentence + 1 focused question).`;

function computeStageForElapsed(
  elapsedSeconds: number,
  targetDurationMinutes: InterviewDuration,
  mode: InterviewMode
): InterviewStageKey {
  if (mode === 'HR Round') {
    const ratio = elapsedSeconds / Math.max(60, targetDurationMinutes * 60);
    if (ratio < 0.14) return 'intro';
    if (ratio < 0.88) return 'behavioral';
    return 'closing';
  }
  if (mode === 'Project Review Round') {
    const ratio = elapsedSeconds / Math.max(60, targetDurationMinutes * 60);
    if (ratio < 0.1) return 'intro';
    if (ratio < 0.86) return 'project';
    return 'closing';
  }
  if (mode === 'Technical Round') {
    const ratio = elapsedSeconds / Math.max(60, targetDurationMinutes * 60);
    if (ratio < 0.1) return 'intro';
    if (ratio < 0.42) return 'fundamentals';
    if (ratio < 0.86) return 'technical';
    return 'closing';
  }
  const ratio = Math.min(1, elapsedSeconds / Math.max(60, targetDurationMinutes * 60));
  let acc = 0;
  for (const st of INTERVIEW_STAGES) {
    acc += st.ratioOfDuration;
    if (ratio <= acc) return st.key;
  }
  return 'closing';
}

function analyzeAnswerTranscript(
  answer: string,
  expectedConcepts: string[],
  isBehavioral: boolean
): AnswerAnalysis {
  const clean = answer.trim();
  const lower = clean.toLowerCase();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const matched = expectedConcepts.filter((c) => lower.includes(c.toLowerCase()));
  const missing = expectedConcepts.filter((c) => !lower.includes(c.toLowerCase()));
  const conceptRatio = expectedConcepts.length ? matched.length / expectedConcepts.length : 0.5;

  const hasReasoning = /\b(because|therefore|so that|for example|trade-?off|compared to|first|second|then|finally|however|result|measured|tested)\b/i.test(clean);
  const hasConcreteDetail = /\d|%|\b(api|sql|cache|index|model|docker|git|test|log|latency|error|user|database|component|metric|project|team)\b/i.test(clean);
  const isTooShort = wordCount < 14;

  const relevance = Math.round(Math.min(100, Math.max(25, (wordCount >= 8 ? 55 : 28) + conceptRatio * 42 + (hasConcreteDetail ? 6 : 0))));
  const technicalAccuracy = Math.round(Math.min(100, Math.max(20, 38 + conceptRatio * 52 + (hasConcreteDetail ? 10 : 0) - (isTooShort ? 12 : 0))));
  const conceptualUnderstanding = Math.round(Math.min(100, Math.max(22, 40 + conceptRatio * 45 + (hasReasoning ? 14 : 0))));
  const structure = Math.round(Math.min(100, Math.max(30, (wordCount >= 25 ? 64 : wordCount >= 12 ? 50 : 34) + (hasReasoning ? 22 : 0) + (clean.includes('.') ? 8 : 0))));
  const clarity = Math.round(Math.min(100, Math.max(35, (wordCount >= 18 && wordCount <= 260 ? 74 : 56) + (hasReasoning ? 14 : 0))));
  const problemSolving = Math.round(Math.min(100, Math.max(25, 42 + conceptRatio * 34 + (hasReasoning ? 16 : 0) + (hasConcreteDetail ? 8 : 0))));
  const practicalApplication = Math.round(Math.min(100, Math.max(25, 36 + (hasConcreteDetail ? 36 : 12) + conceptRatio * 24)));
  const communication = Math.round(Math.min(100, Math.max(40, Math.round((clarity + structure + relevance) / 3))));

  let starBreakdown: AnswerAnalysis['starBreakdown'] | undefined;
  if (isBehavioral) {
    const hasSit = /\b(when|situation|while|during|project|hackathon|semester|team|internship)\b/i.test(clean);
    const hasTask = /\b(task|goal|needed|deadline|responsible|objective|challenge|problem)\b/i.test(clean);
    const hasAction = /\b(i\s+\w+|built|created|decided|fixed|talked|organized|tested|split|led|implemented|refactored)\b/i.test(clean);
    const hasResult = /\b(result|outcome|finished|improved|reduced|shipped|passed|delivered|solved|success|worked)\b/i.test(clean);
    const hasRefl = /\b(learned|lesson|next time|realized|takeaway|improve|since then|feedback)\b/i.test(clean);
    starBreakdown = {
      situation: hasSit ? 85 : 42,
      task: hasTask ? 82 : 40,
      action: hasAction ? 88 : 45,
      result: hasResult ? 84 : 38,
      reflection: hasRefl ? 85 : 35,
    };
  }

  const strongPoints: string[] = [];
  if (matched.length > 0) strongPoints.push(`Referenced relevant concepts: ${matched.slice(0, 4).join(', ')}.`);
  if (hasReasoning) strongPoints.push('Explained reasoning or trade-offs clearly rather than just stating a label.');
  if (hasConcreteDetail) strongPoints.push('Included concrete technical or project-level detail.');
  if (wordCount >= 35) strongPoints.push('Provided a substantive answer with room for evaluation.');
  if (strongPoints.length === 0) strongPoints.push('Attempted the question directly — add a concrete example to strengthen depth.');

  const feedbackNote = isTooShort
    ? 'Answer is brief; add a concrete example, mechanism, or outcome to demonstrate deeper understanding.'
    : missing.length > 2
    ? `Good direction. Consider also mentioning: ${missing.slice(0, 3).join(', ')}.`
    : 'Clear, grounded response covering key reasoning points.';

  return {
    relevance,
    technicalAccuracy,
    conceptualUnderstanding,
    clarity,
    structure,
    problemSolving,
    practicalApplication,
    communication,
    wordCount,
    feedbackNote,
    missingConcepts: missing.slice(0, 5),
    strongPoints,
    starBreakdown,
  };
}

function buildReport(session: InterviewSessionRecord): InterviewFeedbackReport {
  const turns = session.turns;
  const avg = (arr: number[]) =>
    arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

  const techTurns = turns.filter((t) => t.stageKey === 'fundamentals' || t.stageKey === 'technical');
  const projTurns = turns.filter((t) => t.stageKey === 'project');
  const behTurns = turns.filter((t) => t.stageKey === 'behavioral' || t.stageKey === 'intro');

  const technicalScore = avg((techTurns.length ? techTurns : turns).map((t) => t.analysis.technicalAccuracy));
  const communicationScore = avg(turns.map((t) => t.analysis.communication));
  const problemSolvingScore = avg(turns.map((t) => t.analysis.problemSolving));
  const conceptualScore = avg(turns.map((t) => t.analysis.conceptualUnderstanding));
  const projectScore = avg((projTurns.length ? projTurns : turns).map((t) => t.analysis.practicalApplication));
  const behavioralScore = avg(
    (behTurns.length ? behTurns : turns).map((t) => {
      if (t.analysis.starBreakdown) {
        const sb = t.analysis.starBreakdown;
        return Math.round((sb.situation + sb.task + sb.action + sb.result + sb.reflection) / 5);
      }
      return t.analysis.structure;
    })
  );
  const accuracyScore = avg(turns.map((t) => Math.round((t.analysis.technicalAccuracy + t.analysis.relevance) / 2)));
  const confidenceScore = avg(
    turns.map((t) =>
      Math.round(
        Math.min(
          100,
          Math.max(
            30,
            t.analysis.clarity * 0.45 +
              t.analysis.structure * 0.35 +
              (t.analysis.wordCount >= 22 ? 20 : t.analysis.wordCount >= 12 ? 12 : 4)
          )
        )
      )
    )
  );

  const overallScore = Math.round(
    technicalScore * 0.25 +
      communicationScore * 0.18 +
      problemSolvingScore * 0.17 +
      conceptualScore * 0.15 +
      projectScore * 0.15 +
      behavioralScore * 0.1
  );

  const allMissing = new Map<string, number>();
  for (const t of turns) {
    for (const m of t.analysis.missingConcepts) {
      allMissing.set(m, (allMissing.get(m) || 0) + 1);
    }
  }
  const topicsToRevise = Array.from(allMissing.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([k]) => k);

  const questionReviews: InterviewQuestionReview[] = turns.map((t) => {
    const score = Math.round((t.analysis.technicalAccuracy + t.analysis.clarity + t.analysis.relevance) / 3);
    const relevanceLabel =
      score >= 78 ? 'Strong' : score >= 62 ? 'Solid' : score >= 45 ? 'Needs Depth' : 'Off-Topic';
    const suggestedImprovement =
      t.analysis.missingConcepts.length > 0
        ? `Anchor your answer around "${t.analysis.missingConcepts.slice(0, 3).join('", "')}" and finish with one concrete real-world example or test result.`
        : 'Keep your structure crisp and quantify the real impact or trade-off from your own work.';
    return {
      turnNumber: t.turnNumber,
      stageKey: t.stageKey,
      questionText: t.questionText,
      answerTranscript: t.answerTranscript,
      score,
      relevanceLabel,
      strengths: t.analysis.strongPoints,
      missingConcepts: t.analysis.missingConcepts,
      suggestedImprovement,
      starBreakdown: t.analysis.starBreakdown,
    };
  });

  const sortedByScore = [...questionReviews].sort((a, b) => b.score - a.score);
  const strengths = sortedByScore
    .slice(0, 2)
    .map((q) => `Q${q.turnNumber} (${q.stageKey}): ${q.strengths[0]}`);
  const improvementAreas = sortedByScore
    .slice(-2)
    .filter((q) => q.score < 85)
    .map((q) => `Q${q.turnNumber} (${q.stageKey}): ${q.suggestedImprovement}`);
  if (improvementAreas.length === 0) {
    improvementAreas.push('Try advancing to a longer 30–45 minute session with harder follow-ups.');
  }

  const roleProjects = ACCELERATOR_PROJECTS.filter((p) => p.roleSlug === session.config.roleSlug).slice(0, 3);
  const nextDifficulty: InterviewDifficulty =
    overallScore >= 80 && session.config.difficulty !== 'Advanced'
      ? session.config.difficulty === 'Beginner'
        ? 'Intermediate'
        : 'Advanced'
      : session.config.difficulty;

  return {
    sessionId: session.id,
    generatedAt: new Date().toISOString(),
    durationSeconds: session.elapsedSeconds,
    targetDurationMinutes: session.config.durationMinutes,
    questionsAsked: turns.length + (session.pendingQuestion ? 1 : 0),
    questionsAnswered: turns.length,
    overallScore,
    technicalScore,
    communicationScore,
    problemSolvingScore,
    conceptualScore,
    projectScore,
    behavioralScore,
    confidenceScore,
    accuracyScore,
    scoringFormula:
      'Overall = 25% Technical + 18% Communication + 17% Problem Solving + 15% Conceptual + 15% Project Application + 10% Behavioral/STAR. Confidence & Accuracy derive strictly from transcript clarity, structure, and concept coverage — never accent, gender, or facial expressions.',
    disclaimer:
      'AI-generated practice feedback is for self-improvement only and is not a definitive measure of employability or hiring outcomes.',
    strengths,
    improvementAreas,
    questionReviews,
    topicsToRevise: topicsToRevise.length ? topicsToRevise : ['System trade-offs', 'Quantified project impact'],
    recommendedCourses: [
      { label: `${session.config.roleName} Roadmap`, route: '/roadmaps' },
      { label: 'Academy Skill Courses', route: `/academy?q=${encodeURIComponent(topicsToRevise[0] || session.config.roleName)}` },
      { label: 'Career Game Arena Practice', route: '/game-arena' },
    ],
    recommendedProjects: roleProjects.map((p) => ({
      id: p.id,
      title: p.title,
      route: `/project-accelerator/project/${encodeURIComponent(p.id)}`,
    })),
    nextDifficulty,
  };
}

function buildContextAwareFollowUp(
  answer: string,
  stageKey: InterviewStageKey,
  style: InterviewStyle,
  language: InterviewLanguage,
  missingConcepts: string[]
): { text: string; hint: string } | null {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  if (words.length < 18) {
    const prompt =
      language === 'Telugu'
        ? 'ధన్యవాదాలు. మీ సమాధానాన్ని కొంచెం వివరంగా, ఒక ప్రాక్టికల్ ఉదాహరణతో చెప్పగలరా?'
        : language === 'Hindi'
        ? 'धन्यवाद। क्या आप अपने उत्तर को एक व्यावहारिक उदाहरण के साथ थोड़ा और विस्तार से समझा सकते हैं?'
        : 'Thanks for starting there. Could you expand on that with one specific example or step-by-step reasoning?';
    return {
      text: prompt,
      hint: 'Aim for 3–5 clear sentences: definition, why it matters, and one concrete example.',
    };
  }
  const lower = answer.toLowerCase();
  if (/\b(project|built|app|website|model|api|dashboard|platform|system)\b/.test(lower) && stageKey !== 'closing') {
    const lead = style === 'Strict Technical Bar' ? 'Let us dig deeper into that.' : 'That sounds interesting.';
    const extra = missingConcepts[0] ? ` Specifically, how did you think about ${missingConcepts[0]}?` : '';
    return {
      text: `${lead} You mentioned something practical you worked on — what was the trickiest bottleneck or bug you ran into there, and how did you verify the fix?${extra}`,
      hint: 'Explain the symptom, how you isolated the root cause, the exact fix, and how you tested it.',
    };
  }
  return null;
}

export function registerInterviewRoutes(
  app: Express,
  opts: {
    ai: GoogleGenAI | null;
    tryVerifyFirebase: (req: Request) => Promise<{ uid: string; email?: string; emailVerified?: boolean } | null>;
    incrementAiCounter: () => void;
  }
) {
  const getOwnerId = async (req: Request): Promise<string> => {
    const fb = await opts.tryVerifyFirebase(req);
    if (fb) return fb.uid;
    const rawGuest =
      typeof req.headers['x-devlearn-student-id'] === 'string'
        ? req.headers['x-devlearn-student-id'].trim()
        : '';
    if (rawGuest && /^[a-zA-Z0-9_-]{8,80}$/.test(rawGuest)) return `stu_${rawGuest}`;
    return 'stu_guest_default';
  };

  // Dashboard Overview + History + Trends
  app.get('/api/interviews/overview', async (req: Request, res: Response) => {
    const ownerId = await getOwnerId(req);
    const sessions = getOwnerSessions(ownerId);
    const completed = sessions.filter((s) => s.report);
    const avg = (nums: number[]) => (nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0);

    // Fetch student's permitted/tracked DEVLEARN projects from projectStore
    const pStore = getProjectStore();
    const userStates = pStore.studentStates[ownerId] || {};
    const studentProjects = Object.values(userStates)
      .filter((st) => st.bookmarked || st.status === 'in_progress' || st.status === 'completed')
      .map((st) => {
        const proj = ACCELERATOR_PROJECTS.find((p) => p.id === st.projectId);
        if (!proj) return null;
        return {
          id: proj.id,
          title: proj.title,
          roleName: proj.roleName,
          status: st.status,
          summary: proj.overview.slice(0, 220),
          tools: proj.tools.slice(0, 4).map((t) => t.name),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const weakTopicsMap = new Map<string, number>();
    for (const s of completed) {
      for (const t of s.report?.topicsToRevise || []) {
        weakTopicsMap.set(t, (weakTopicsMap.get(t) || 0) + 1);
      }
    }

    return res.json({
      stats: {
        totalSessions: sessions.length,
        completedSessions: completed.length,
        overallAvg: avg(completed.map((s) => s.report!.overallScore)),
        communicationAvg: avg(completed.map((s) => s.report!.communicationScore)),
        technicalAvg: avg(completed.map((s) => s.report!.technicalScore)),
        readinessScore: avg(completed.slice(0, 3).map((s) => s.report!.overallScore)),
      },
      improvementHistory: completed
        .slice(0, 10)
        .reverse()
        .map((s) => ({
          id: s.id,
          date: s.startedAt.slice(0, 10),
          category: s.config.category,
          overall: s.report!.overallScore,
          technical: s.report!.technicalScore,
          communication: s.report!.communicationScore,
        })),
      suggestedPracticeAreas: Array.from(weakTopicsMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([k]) => k),
      sessions: sessions.slice(0, 25).map((s) => ({
        id: s.id,
        roleName: s.config.roleName,
        category: s.config.category,
        mode: s.config.interviewMode,
        difficulty: s.config.difficulty,
        language: s.config.language,
        durationMinutes: s.config.durationMinutes,
        elapsedSeconds: s.elapsedSeconds,
        status: s.status,
        questionsAnswered: s.turns.length,
        overallScore: s.report?.overallScore ?? null,
        startedAt: s.startedAt,
      })),
      studentProjects,
      categories: INTERVIEW_CATEGORIES,
      modes: INTERVIEW_MODES,
      stages: INTERVIEW_STAGES,
    });
  });

  // Start new session (20–60 min minimum target)
  app.post('/api/interviews/start', interviewLimiter, async (req: Request, res: Response) => {
    const parsed = startSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid interview configuration.', details: parsed.error.flatten() });
    }
    const ownerId = await getOwnerId(req);
    const config = parsed.data;

    let permittedProjectContext: InterviewSessionRecord['permittedProjectContext'] = [];
    if (config.useStudentProjects) {
      const pStore = getProjectStore();
      const userStates = pStore.studentStates[ownerId] || {};
      const allowedIds =
        config.permittedProjectIds.length > 0
          ? config.permittedProjectIds
          : Object.keys(userStates);
      permittedProjectContext = allowedIds
        .map((pid) => ACCELERATOR_PROJECTS.find((p) => p.id === pid))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 5)
        .map((p) => ({
          id: p.id,
          title: p.title,
          summary: p.overview.slice(0, 220),
          tools: p.tools.slice(0, 4).map((t) => t.name),
        }));
    }

    const opening = pickOpeningQuestion(config.category, config.roleName);
    let welcomeQuestion = opening.text;

    if (opts.ai) {
      try {
        opts.incrementAiCounter();
        const langNote =
          config.language === 'English'
            ? 'Reply in clear English.'
            : `Reply warmly in ${config.language} (technical terms in English ok).`;
        const aiRes = await runManagedGeminiInteraction(opts.ai, {
          tag: 'interview-start',
          system_instruction: `${INTERVIEWER_SYSTEM_PROMPT}\n${langNote}`,
          input: `${config.durationMinutes}m ${config.interviewMode} (${config.category}) | Role: ${config.roleName} | Exp: ${config.experienceLevel} | Diff: ${config.difficulty} | Style: ${config.interviewStyle}.${
            config.companyPattern ? ` Pattern: "${config.companyPattern}".` : ''
          } Greet briefly (1 sentence) and ask ONE Stage 1 intro question.`,
          thinkingLevel: 'low',
          maxOutputChars: 600,
          cacheTtlMs: 1000 * 60 * 5,
        });
        if (aiRes.outputText.length > 20) welcomeQuestion = aiRes.outputText;
      } catch {
        // Fallback to curated opening question
      }
    }

    const session: InterviewSessionRecord = {
      id: `iv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId,
      config,
      status: 'active',
      currentStageKey: 'intro',
      pendingQuestion: {
        text: welcomeQuestion,
        stageKey: 'intro',
        hintText: opening.hint,
        isFollowUp: false,
        isBehavioral: false,
      },
      turns: [],
      sessionNotes: '',
      elapsedSeconds: 0,
      startedAt: new Date().toISOString(),
      permittedProjectContext,
    };

    saveInterviewSession(session);
    return res.status(201).json({ session });
  });

  // Submit answer transcript & get context-aware next question / follow-up
  app.post('/api/interviews/:sessionId/turn', interviewLimiter, async (req: Request, res: Response) => {
    const parsed = turnSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide your answer before continuing.' });
    }
    const ownerId = await getOwnerId(req);
    const session = getSessionById(ownerId, req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Interview session not found.' });
    }
    if (session.status !== 'active' || !session.pendingQuestion) {
      return res.status(409).json({ error: 'This interview session is already closed.' });
    }

    const { answerTranscript, inputMode, elapsedSeconds, sessionNotes, clientTurnToken } = parsed.data;

    // Idempotency dedupe: if client retries with the same turn token, return existing session without duplicate Gemini call
    if (clientTurnToken) {
      const existingTurn = session.turns.find(
        (t) => (t as { clientTurnToken?: string }).clientTurnToken === clientTurnToken
      );
      if (existingTurn) {
        return res.json({
          session,
          deduped: true,
          practiceFeedback: session.config.interviewMode === 'Practice Mode' ? existingTurn.analysis.feedbackNote : null,
          targetReached: session.elapsedSeconds >= session.config.durationMinutes * 60,
        });
      }
    }

    const prevQ = session.pendingQuestion;
    const expectedConcepts = getExpectedConceptsForQuestion(
      session.config.category,
      prevQ.stageKey,
      prevQ.text
    );
    const analysis = analyzeAnswerTranscript(
      answerTranscript,
      expectedConcepts,
      Boolean(prevQ.isBehavioral || prevQ.stageKey === 'behavioral')
    );

    const turnRecord = {
      id: `t_${Date.now()}_${session.turns.length + 1}`,
      turnNumber: session.turns.length + 1,
      stageKey: prevQ.stageKey,
      questionText: prevQ.text,
      answerTranscript: answerTranscript.trim(),
      inputMode,
      hintText: prevQ.hintText,
      isFollowUp: prevQ.isFollowUp,
      analysis,
      createdAt: new Date().toISOString(),
      ...(clientTurnToken ? { clientTurnToken } : {}),
    };
    session.turns.push(turnRecord);
    session.elapsedSeconds = Math.max(session.elapsedSeconds, Math.round(elapsedSeconds));
    if (typeof sessionNotes === 'string') session.sessionNotes = sessionNotes;

    const nextStage = computeStageForElapsed(
      session.elapsedSeconds,
      session.config.durationMinutes,
      session.config.interviewMode
    );
    session.currentStageKey = nextStage;

    const usedQuestions = new Set(session.turns.map((t) => t.questionText));
    const projectTitles = session.permittedProjectContext.map((p) => p.title);

    // Choose follow-up or next stage question
    const curStageTurns = session.turns.filter((t) => t.stageKey === nextStage).length;
    const shouldTryFollowUp = !prevQ.isFollowUp && curStageTurns <= 2 && session.turns.length >= 1;
    const fallbackFollow = shouldTryFollowUp
      ? buildContextAwareFollowUp(
          answerTranscript,
          nextStage,
          session.config.interviewStyle,
          session.config.language,
          analysis.missingConcepts
        )
      : null;

    const curated = pickCuratedStageQuestion(session.config.category, nextStage, usedQuestions, projectTitles);
    let nextQuestionText = fallbackFollow ? fallbackFollow.text : curated.text;
    let nextHint = fallbackFollow ? fallbackFollow.hint : curated.hint;
    let isFollowUp = Boolean(fallbackFollow);

    // Live conversational follow-up via centralized Gemini AI manager (compact context to reduce tokens)
    if (opts.ai) {
      try {
        opts.incrementAiCounter();
        const recentTranscript = session.turns
          .slice(-2)
          .map((t) => `Q(${t.stageKey}): ${t.questionText.slice(0, 180)}\nA: ${t.answerTranscript.slice(0, 380)}`)
          .join('\n');
        const priorPrefixes = session.turns
          .slice(-8)
          .map((t) => t.questionText.slice(0, 48).replace(/\s+/g, ' '))
          .join(' | ');
        const langNote =
          session.config.language === 'English'
            ? 'Clear English.'
            : `Language: ${session.config.language} (EN tech terms ok).`;
        const practiceNote =
          session.config.interviewMode === 'Practice Mode'
            ? 'Add a 1-sentence coaching tip first.'
            : 'Do not reveal answers or scores.';
        const projectNote =
          session.permittedProjectContext.length > 0 && nextStage === 'project'
            ? `Projects: ${session.permittedProjectContext.map((p) => `${p.title} (${p.tools.slice(0, 3).join(',')})`).join('; ')}.`
            : '';

        const aiRes = await runManagedGeminiInteraction(opts.ai, {
          tag: 'interview-turn',
          system_instruction: `${INTERVIEWER_SYSTEM_PROMPT}\n${langNote} ${practiceNote}`,
          input: `Role:${session.config.roleName} (${session.config.difficulty}, ${session.config.interviewStyle}) | ${Math.round(session.elapsedSeconds / 60)}/${session.config.durationMinutes}m | Stage:${nextStage.toUpperCase()}.\n${projectNote}\nAsked: ${priorPrefixes}\nRecent:\n${recentTranscript}\nReply: 1 brief reaction + 1 relevant question.`,
          thinkingLevel: 'low',
          maxOutputChars: 650,
          timeoutMs: 12000,
        });
        if (aiRes.outputText.length > 15) {
          nextQuestionText = aiRes.outputText;
          isFollowUp = shouldTryFollowUp;
        }
      } catch {
        // Keep deterministic contextual follow-up / curated question
      }
    }

    session.pendingQuestion = {
      text: nextQuestionText,
      stageKey: nextStage,
      hintText: session.config.interviewMode === 'Practice Mode' ? nextHint : undefined,
      isFollowUp,
      isBehavioral: nextStage === 'behavioral' || curated.isBehavioral,
    };

    saveInterviewSession(session);
    return res.json({
      session,
      practiceFeedback: session.config.interviewMode === 'Practice Mode' ? analysis.feedbackNote : null,
      targetReached: session.elapsedSeconds >= session.config.durationMinutes * 60,
    });
  });

  // Complete or end interview early and generate full evidence-backed report
  app.post('/api/interviews/:sessionId/complete', interviewLimiter, async (req: Request, res: Response) => {
    const ownerId = await getOwnerId(req);
    const session = getSessionById(ownerId, req.params.sessionId);
    if (!session) return res.status(404).json({ error: 'Interview session not found.' });

    const elapsedSeconds =
      typeof req.body?.elapsedSeconds === 'number' && req.body.elapsedSeconds >= 0
        ? Math.round(req.body.elapsedSeconds)
        : session.elapsedSeconds;
    const endedEarly = Boolean(req.body?.endedEarly);

    session.elapsedSeconds = Math.max(session.elapsedSeconds, elapsedSeconds);
    session.status = endedEarly ? 'ended_early' : 'completed';
    session.completedAt = new Date().toISOString();
    if (session.turns.length > 0) {
      session.report = buildReport(session);
    }
    session.pendingQuestion = null;
    saveInterviewSession(session);

    return res.json({ session, report: session.report || null });
  });

  // Retrieve single session
  app.get('/api/interviews/:sessionId', async (req: Request, res: Response) => {
    const ownerId = await getOwnerId(req);
    const session = getSessionById(ownerId, req.params.sessionId);
    if (!session) return res.status(404).json({ error: 'Interview session not found.' });
    return res.json({ session });
  });

  // Delete personal interview record
  app.delete('/api/interviews/:sessionId', async (req: Request, res: Response) => {
    const ownerId = await getOwnerId(req);
    const ok = deleteOwnerSession(ownerId, req.params.sessionId);
    if (!ok) return res.status(404).json({ error: 'Interview session not found.' });
    return res.json({ deleted: true });
  });
}
