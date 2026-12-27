import { Express, Request, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import type { GoogleGenAI } from '@google/genai';
import {
  findQuestionById,
  generateCertificateNumber,
  getActiveSuspension,
  getAllCourses,
  getApprovedQuestionsForCourse,
  getBestPassedResult,
  getCourseById,
  getRetakeLock,
  getRoundMeta,
  getStore,
  hasPassedRound,
  hashPassword,
  logAdminAction,
  persistStore,
  sanitizeQuestion,
  verifyPasswordHash,
  type StoredAttempt,
  type StoredCertificate,
  type StoredPassport,
  type StoredPaymentOrder,
  type StoredUpiSubmission,
} from './examStore';

interface AuthIdentity {
  uid: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
}

const TOKEN_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function signAdminToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, role: 'admin', exp: Date.now() + ADMIN_TOKEN_TTL_MS })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `dladm.${payload}.${sig}`;
}

function verifyAdminToken(token: string): { email: string } | null {
  if (!token.startsWith('dladm.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (parsed.role !== 'admin' || !parsed.email || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

function safeEqualText(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function getSafeStudentId(req: Request, verifiedUser: AuthIdentity | null): { userId: string; email: string; displayName: string } | null {
  if (verifiedUser) {
    return { userId: verifiedUser.uid, email: verifiedUser.email, displayName: verifiedUser.displayName };
  }
  const rawGuest = typeof req.headers['x-devlearn-student-id'] === 'string'
    ? req.headers['x-devlearn-student-id'].trim()
    : '';
  if (rawGuest && /^[a-zA-Z0-9_-]{8,80}$/.test(rawGuest)) {
    const name = typeof req.headers['x-devlearn-student-name'] === 'string'
      ? req.headers['x-devlearn-student-name'].trim().slice(0, 80)
      : 'Student';
    return { userId: `stu_${rawGuest}`, email: '', displayName: name || 'Student' };
  }
  return null;
}

export function registerDevlearnRoutes(
  app: Express,
  opts: {
    ai: GoogleGenAI | null;
    tryVerifyFirebase: (req: Request) => Promise<{ uid: string; email?: string; emailVerified?: boolean } | null>;
    bootstrapAdminEmail: string;
    incrementAiCounter: () => void;
    getQuotaSnapshot: () => { youtubeUnitsUsed: number; youtubeDailyLimit: number; cacheEntries: number; aiRequestsToday: number };
  }
) {
  const resolveAuth = async (req: Request): Promise<AuthIdentity | null> => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const token = header.slice('Bearer '.length).trim();
      const customAdmin = verifyAdminToken(token);
      if (customAdmin) {
        return {
          uid: `admin:${customAdmin.email}`,
          email: customAdmin.email,
          displayName: 'DEVLEARN Administrator',
          isAdmin: true,
        };
      }
    }
    const fb = await opts.tryVerifyFirebase(req);
    if (fb) {
      const isBootstrapAdmin = Boolean(fb.emailVerified && fb.email === opts.bootstrapAdminEmail);
      return {
        uid: fb.uid,
        email: fb.email || '',
        displayName: fb.email ? fb.email.split('@')[0] : 'Student',
        isAdmin: isBootstrapAdmin,
      };
    }
    return null;
  };

  const requireAdmin = async (req: Request, res: Response): Promise<AuthIdentity | null> => {
    const user = await resolveAuth(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: 'Administrator authentication required.' });
      return null;
    }
    return user;
  };

  // =========================================================================
  // 1. PRIVATE ADMIN AUTHENTICATION (Zero credentials in frontend or source!)
  // =========================================================================
  app.get('/api/admin/auth-status', (_req: Request, res: Response) => {
    const store = getStore();
    const envConfigured = Boolean(process.env.ADMIN_DASHBOARD_EMAIL && process.env.ADMIN_DASHBOARD_PASSWORD);
    return res.json({
      envConfigured,
      claimed: Boolean(store.adminCredential),
      setupRequired: !envConfigured && !store.adminCredential,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const store = getStore();
    const envConfigured = Boolean(process.env.ADMIN_DASHBOARD_EMAIL && process.env.ADMIN_DASHBOARD_PASSWORD);
    if (envConfigured || store.adminCredential) {
      return res.status(409).json({ error: 'Administrator account is already configured.' });
    }
    const parsed = z.object({
      email: z.string().email().max(160),
      password: z.string().min(8).max(160),
    }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Provide a valid email and a password of at least 8 characters.' });
    }
    const { salt, hash } = hashPassword(parsed.data.password);
    store.adminCredential = {
      email: parsed.data.email.trim().toLowerCase(),
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    persistStore();
    logAdminAction(`admin:${store.adminCredential.email}`, 'admin_setup_claimed', 'system', 'Initial admin password claimed');
    return res.json({ token: signAdminToken(store.adminCredential.email), email: store.adminCredential.email });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const parsed = z.object({
      email: z.string().email().max(160),
      password: z.string().min(1).max(200),
    }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter a valid email and password.' });
    }
    const emailInput = parsed.data.email.trim().toLowerCase();
    const passwordInput = parsed.data.password;

    // 1. Environment variable passcode always takes priority
    const envEmail = (process.env.ADMIN_DASHBOARD_EMAIL || '').trim().toLowerCase();
    const envPassword = process.env.ADMIN_DASHBOARD_PASSWORD || '';
    if (envEmail && envPassword) {
      const okEmail = safeEqualText(emailInput, envEmail);
      const okPass = safeEqualText(passwordInput, envPassword);
      if (!okEmail || !okPass) {
        return res.status(401).json({ error: 'Invalid credentials.' });
      }
      logAdminAction(`admin:${envEmail}`, 'admin_login', 'session', 'Server-side env admin sign in');
      return res.json({ token: signAdminToken(envEmail), email: envEmail });
    }

    // 2. Otherwise verify against claimed scrypt hash
    const store = getStore();
    if (!store.adminCredential) {
      return res.status(412).json({ error: 'Admin password not yet configured. Complete first-run setup or set secrets.' });
    }
    const okEmail = safeEqualText(emailInput, store.adminCredential.email);
    const okPass = verifyPasswordHash(passwordInput, store.adminCredential.salt, store.adminCredential.hash);
    if (!okEmail || !okPass) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    logAdminAction(`admin:${store.adminCredential.email}`, 'admin_login', 'session', 'Admin dashboard sign in');
    return res.json({ token: signAdminToken(store.adminCredential.email), email: store.adminCredential.email });
  });

  // =========================================================================
  // 2. LEARNING TIME HEARTBEAT (Tracks student study duration for Admin)
  // =========================================================================
  app.post('/api/learning/heartbeat', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(200).json({ tracked: false });

    const parsed = z.object({
      route: z.string().max(120).default('/'),
      skillsCompleted: z.number().int().min(0).max(500).default(0),
      deltaMinutes: z.number().int().min(1).max(5).default(1),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid heartbeat.' });

    const store = getStore();
    const existing = store.learningSessions[stu.userId];
    store.learningSessions[stu.userId] = {
      userId: stu.userId,
      userEmail: stu.email || existing?.userEmail || '',
      displayName: stu.displayName || existing?.displayName || 'Student',
      minutesSpent: (existing?.minutesSpent || 0) + parsed.data.deltaMinutes,
      lastRoute: parsed.data.route,
      skillsCompleted: Math.max(existing?.skillsCompleted || 0, parsed.data.skillsCompleted),
      updatedAt: new Date().toISOString(),
    };
    persistStore();
    return res.json({ tracked: true, totalMinutes: store.learningSessions[stu.userId].minutesSpent });
  });

  // =========================================================================
  // 3. ASSESSMENT CENTER — COURSES & STATUS
  // =========================================================================
  app.get('/api/exams/courses', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    const courses = getAllCourses().filter((c) => c.isActive);
    const activeSuspension = stu ? getActiveSuspension(stu.userId) : null;

    const payload = courses.map((c) => {
      const r1Passed = stu ? hasPassedRound(stu.userId, c.id, 1) : false;
      const r2Passed = stu ? hasPassedRound(stu.userId, c.id, 2) : false;
      const r3Passed = stu ? hasPassedRound(stu.userId, c.id, 3) : false;
      return {
        id: c.id,
        category: c.category,
        slug: c.slug,
        name: c.name,
        domainName: c.domainName,
        badge: c.badge,
        round1Questions: c.round1Questions,
        round2Questions: c.round2Questions,
        round3Questions: c.round3Questions,
        round1PassMarks: c.round1PassMarks,
        round2PassMarks: c.round2PassMarks,
        round3PassMarks: c.round3PassMarks,
        progress: stu
          ? {
              r1Passed,
              r2Passed,
              r3Passed,
              r1LockUntil: getRetakeLock(stu.userId, c.id, 1),
              r2LockUntil: getRetakeLock(stu.userId, c.id, 2),
              r3LockUntil: getRetakeLock(stu.userId, c.id, 3),
              r1Best: getBestPassedResult(stu.userId, c.id, 1)?.score ?? null,
              r2Best: getBestPassedResult(stu.userId, c.id, 2)?.score ?? null,
              r3Best: getBestPassedResult(stu.userId, c.id, 3)?.score ?? null,
            }
          : null,
      };
    });

    return res.json({
      courses: payload,
      suspension: activeSuspension,
      serverTime: new Date().toISOString(),
    });
  });

  // Start or Resume an Examination Round (NO TIME LIMIT, server-enforced rules)
  app.post('/api/exams/start', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required to start an assessment.' });

    const parsed = z.object({
      courseId: z.string().min(1).max(100),
      round: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      confirmedInstructions: z.literal(true),
    }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please confirm the examination instructions before starting.' });
    }

    const activeSusp = getActiveSuspension(stu.userId);
    if (activeSusp) {
      return res.status(423).json({
        error: 'Your examination is temporarily suspended due to repeated violations.',
        suspension: activeSusp,
        serverTime: new Date().toISOString(),
      });
    }

    const course = getCourseById(parsed.data.courseId);
    if (!course || !course.isActive) return res.status(404).json({ error: 'Examination course not found.' });

    const { round } = parsed.data;
    // Enforce sequential unlocking
    if (round === 2 && !hasPassedRound(stu.userId, course.id, 1)) {
      return res.status(403).json({ error: 'Pass Round 1 before unlocking Round 2.' });
    }
    if (round === 3 && !hasPassedRound(stu.userId, course.id, 2)) {
      return res.status(403).json({ error: 'Pass Round 2 before unlocking Round 3.' });
    }

    // Enforce server-side 24-hour retake lock
    const lockUntil = getRetakeLock(stu.userId, course.id, round);
    if (lockUntil) {
      return res.status(429).json({
        error: 'You must wait 24 hours before retaking this failed round.',
        retakeEligibleAt: lockUntil,
        serverTime: new Date().toISOString(),
      });
    }

    const store = getStore();
    // Resume existing in-progress attempt for same course/round (refresh & reconnect safe!)
    let attempt = store.attempts.find(
      (a) => a.userId === stu.userId && a.courseId === course.id && a.round === round && (a.status === 'in_progress' || a.status === 'suspended')
    );

    if (attempt && attempt.status === 'suspended') {
      // If suspension already expired, automatically restore to in_progress
      attempt.status = 'in_progress';
      persistStore();
    }

    if (!attempt) {
      const bank = getApprovedQuestionsForCourse(course.id, round);
      const { total, passMarks } = getRoundMeta(course, round);
      // Shuffle question order per attempt (no repeats within the same attempt)
      const shuffled = [...bank];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = crypto.randomInt(0, i + 1);
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const selected = shuffled.slice(0, total);
      attempt = {
        id: `att-${Date.now()}-${crypto.randomInt(1000, 9999)}`,
        userId: stu.userId,
        userEmail: stu.email,
        userName: stu.displayName,
        courseId: course.id,
        examCategory: course.category,
        round,
        questionIds: selected.map((q) => q.id),
        answers: {},
        markedForReview: [],
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        totalQuestions: selected.length,
        passMarks,
        violationCount: 0,
      };
      store.attempts.unshift(attempt);
      persistStore();
    }

    // Build sanitized public question payload (NEVER exposes correctIndex or explanation!)
    const questions = attempt.questionIds
      .map((qid) => findQuestionById(course.id, round, qid))
      .filter((q): q is NonNullable<typeof q> => Boolean(q))
      .map(sanitizeQuestion);

    return res.json({
      attempt: {
        id: attempt.id,
        courseId: attempt.courseId,
        courseName: course.name,
        domainName: course.domainName,
        examCategory: attempt.examCategory,
        round: attempt.round,
        totalQuestions: attempt.totalQuestions,
        passMarks: attempt.passMarks,
        answers: attempt.answers,
        markedForReview: attempt.markedForReview,
        violationCount: attempt.violationCount,
        status: attempt.status,
        startedAt: attempt.startedAt,
      },
      questions,
      serverTime: new Date().toISOString(),
    });
  });

  // Real-time answer save (checks server-side, NEVER reveals correct answer during active exam!)
  app.post('/api/exams/answer', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required.' });

    const parsed = z.object({
      attemptId: z.string().min(1),
      questionId: z.string().min(1),
      selectedOption: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).optional(),
      toggleReview: z.boolean().optional(),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid answer payload.' });

    const activeSusp = getActiveSuspension(stu.userId);
    if (activeSusp) {
      return res.status(423).json({ error: 'Assessment suspended.', suspension: activeSusp });
    }

    const store = getStore();
    const attempt = store.attempts.find((a) => a.id === parsed.data.attemptId && a.userId === stu.userId);
    if (!attempt || attempt.status !== 'in_progress') {
      return res.status(404).json({ error: 'Active attempt not found.' });
    }
    if (!attempt.questionIds.includes(parsed.data.questionId)) {
      return res.status(400).json({ error: 'Question does not belong to this attempt.' });
    }

    if (parsed.data.selectedOption !== undefined) {
      attempt.answers[parsed.data.questionId] = parsed.data.selectedOption;
    }
    if (parsed.data.toggleReview) {
      const set = new Set(attempt.markedForReview);
      if (set.has(parsed.data.questionId)) set.delete(parsed.data.questionId);
      else set.add(parsed.data.questionId);
      attempt.markedForReview = Array.from(set);
    }
    persistStore();

    return res.json({
      saved: true,
      answeredCount: Object.keys(attempt.answers).length,
      markedForReview: attempt.markedForReview,
    });
  });

  // Record deduplicated violation; 3rd confirmed violation triggers 10-minute server suspension
  app.post('/api/exams/violation', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required.' });

    const parsed = z.object({
      attemptId: z.string().min(1),
      violationType: z.enum(['tab_hidden', 'window_blur', 'fullscreen_exit', 'page_leave']),
      details: z.string().max(240).default(''),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid violation payload.' });

    const store = getStore();
    const attempt = store.attempts.find((a) => a.id === parsed.data.attemptId && a.userId === stu.userId);
    if (!attempt || attempt.status !== 'in_progress') {
      return res.json({ ignored: true });
    }

    const now = Date.now();
    // Server-side 4-second deduplication cooldown so one tab switch never triggers double counts
    if (attempt.lastViolationAt && now - attempt.lastViolationAt < 4000) {
      return res.json({
        deduplicated: true,
        violationCount: attempt.violationCount,
        suspended: false,
      });
    }

    attempt.lastViolationAt = now;
    attempt.violationCount += 1;

    store.violations.unshift({
      id: `vio-${now}-${crypto.randomInt(100, 999)}`,
      attemptId: attempt.id,
      userId: stu.userId,
      violationType: parsed.data.violationType,
      details: parsed.data.details,
      occurredAt: new Date(now).toISOString(),
    });

    if (attempt.violationCount >= 3) {
      attempt.status = 'suspended';
      const course = getCourseById(attempt.courseId);
      const susp = {
        id: `susp-${now}-${crypto.randomInt(100, 999)}`,
        userId: stu.userId,
        userEmail: attempt.userEmail || stu.email,
        userName: attempt.userName || stu.displayName,
        attemptId: attempt.id,
        courseId: attempt.courseId,
        courseName: course?.name || attempt.courseId,
        round: attempt.round,
        reason: `3 confirmed examination violations (${parsed.data.violationType})`,
        suspendedAt: new Date(now).toISOString(),
        suspensionUntil: new Date(now + 10 * 60 * 1000).toISOString(), // 10 minutes
        isActive: true,
      };
      store.suspensions.unshift(susp);
      persistStore();
      return res.json({
        violationCount: attempt.violationCount,
        suspended: true,
        suspension: susp,
        serverTime: new Date(now).toISOString(),
      });
    }

    persistStore();
    return res.json({
      violationCount: attempt.violationCount,
      suspended: false,
      warning:
        attempt.violationCount === 1
          ? 'Warning 1/3: Leaving the exam window or exiting fullscreen is recorded as a violation.'
          : 'Final Warning 2/3: One more confirmed violation will suspend this examination for 10 minutes.',
    });
  });

  // Final Submission — Server-Side Grading & Real-Time Answer Review
  app.post('/api/exams/submit', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required.' });

    const parsed = z.object({ attemptId: z.string().min(1) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Attempt ID required.' });

    const store = getStore();
    const attempt = store.attempts.find((a) => a.id === parsed.data.attemptId && a.userId === stu.userId);
    if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
    if (attempt.status === 'submitted') {
      return res.status(409).json({ error: 'This attempt was already submitted.' });
    }
    const activeSusp = getActiveSuspension(stu.userId);
    if (activeSusp) {
      return res.status(423).json({ error: 'Cannot submit while suspended.', suspension: activeSusp });
    }

    let correctCount = 0;
    const review = attempt.questionIds.map((qid) => {
      const q = findQuestionById(attempt.courseId, attempt.round, qid);
      const selected = attempt.answers[qid] ?? null;
      const isCorrect = q ? selected === q.correctIndex : false;
      if (isCorrect) correctCount += 1;
      return {
        questionId: qid,
        questionText: q?.questionText || '',
        options: q?.options || ['', '', '', ''],
        selectedOption: selected,
        correctOption: q?.correctIndex ?? 0,
        isCorrect,
        explanation: q?.explanation || '',
      };
    });

    const totalQuestions = attempt.totalQuestions;
    const incorrectCount = totalQuestions - correctCount;
    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;
    const passed = correctCount >= attempt.passMarks;
    const now = Date.now();
    const retakeEligibleAt = passed ? null : new Date(now + 24 * 60 * 60 * 1000).toISOString();

    attempt.status = 'submitted';
    attempt.submittedAt = new Date(now).toISOString();
    attempt.score = correctCount;
    attempt.passed = passed;

    const result = {
      attemptId: attempt.id,
      userId: stu.userId,
      courseId: attempt.courseId,
      round: attempt.round,
      score: correctCount,
      totalQuestions,
      correctCount,
      incorrectCount,
      percentage,
      passMarks: attempt.passMarks,
      passed,
      retakeEligibleAt,
      completedAt: attempt.submittedAt,
    };
    store.results.unshift(result);
    persistStore();

    return res.json({
      result,
      review,
      allRoundsPassed:
        hasPassedRound(stu.userId, attempt.courseId, 1) &&
        hasPassedRound(stu.userId, attempt.courseId, 2) &&
        hasPassedRound(stu.userId, attempt.courseId, 3),
    });
  });

  // =========================================================================
  // 4. CERTIFICATES — INDIVIDUAL ROUNDS & FULL 3-ROUND MASTER + VERIFICATION
  // =========================================================================
  app.get('/api/certificates/mine', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.json({ certificates: [] });
    const store = getStore();
    return res.json({
      certificates: store.certificates.filter((c) => c.userId === stu.userId),
    });
  });

  app.post('/api/certificates/issue', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required.' });

    const parsed = z.object({
      courseId: z.string().min(1),
      certificateType: z.enum(['round_1', 'round_2', 'round_3', 'full']),
      certificateName: z.string().min(2).max(100),
    }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter your full certificate name (2–100 characters).' });
    }

    const course = getCourseById(parsed.data.courseId);
    if (!course) return res.status(404).json({ error: 'Course not found.' });

    const { certificateType, certificateName } = parsed.data;
    const r1 = getBestPassedResult(stu.userId, course.id, 1);
    const r2 = getBestPassedResult(stu.userId, course.id, 2);
    const r3 = getBestPassedResult(stu.userId, course.id, 3);

    if (certificateType === 'round_1' && !r1) return res.status(403).json({ error: 'Pass Round 1 first.' });
    if (certificateType === 'round_2' && !r2) return res.status(403).json({ error: 'Pass Round 2 first.' });
    if (certificateType === 'round_3' && !r3) return res.status(403).json({ error: 'Pass Round 3 first.' });
    if (certificateType === 'full' && (!r1 || !r2 || !r3)) {
      return res.status(403).json({ error: 'Pass all three examination rounds before issuing the final certificate.' });
    }

    const store = getStore();
    const existing = store.certificates.find(
      (c) =>
        c.userId === stu.userId &&
        c.courseId === course.id &&
        c.certificateType === certificateType &&
        c.verificationStatus === 'valid'
    );
    if (existing) {
      // Allow updating confirmed name if unchanged course/round? Return updated record cleanly.
      existing.certificateName = certificateName.trim();
      persistStore();
      return res.json({ certificate: existing });
    }

    const single = certificateType === 'round_1' ? r1 : certificateType === 'round_2' ? r2 : certificateType === 'round_3' ? r3 : undefined;

    const cert: StoredCertificate = {
      id: `cert-${Date.now()}-${crypto.randomInt(100, 999)}`,
      certificateNumber: generateCertificateNumber(certificateType),
      certificateType,
      userId: stu.userId,
      courseId: course.id,
      courseName: course.name,
      domainName: course.domainName,
      certificateName: certificateName.trim(),
      completionDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      round1Score: r1 ? `${r1.score} / ${r1.totalQuestions} (${Math.round(r1.percentage)}%)` : undefined,
      round2Score: r2 ? `${r2.score} / ${r2.totalQuestions} (${Math.round(r2.percentage)}%)` : undefined,
      round3Score: r3 ? `${r3.score} / ${r3.totalQuestions} (${Math.round(r3.percentage)}%)` : undefined,
      singleRoundScore: single ? `${single.score} / ${single.totalQuestions} (${Math.round(single.percentage)}%)` : undefined,
      singleRoundQuestions: single?.totalQuestions,
      verificationStatus: 'valid',
      authorizedSignature: 'Sharif Shaik',
      createdAt: new Date().toISOString(),
    };
    store.certificates.unshift(cert);
    persistStore();

    return res.json({ certificate: cert });
  });

  // Public Certificate Verification (zero private user info exposed!)
  app.get('/api/certificates/verify/:certNumber', (req: Request, res: Response) => {
    const num = String(req.params.certNumber || '').trim().toUpperCase();
    const store = getStore();
    const cert = store.certificates.find((c) => c.certificateNumber.toUpperCase() === num);
    if (!cert) return res.status(404).json({ valid: false, error: 'Certificate ID not found.' });

    return res.json({
      valid: cert.verificationStatus === 'valid',
      certificate: {
        certificateNumber: cert.certificateNumber,
        certificateType: cert.certificateType,
        certificateName: cert.certificateName,
        courseName: cert.courseName,
        domainName: cert.domainName,
        completionDate: cert.completionDate,
        round1Score: cert.round1Score,
        round2Score: cert.round2Score,
        round3Score: cert.round3Score,
        singleRoundScore: cert.singleRoundScore,
        verificationStatus: cert.verificationStatus,
        authorizedSignature: cert.authorizedSignature,
        issuingPlatform: 'DEVLEARN',
      },
    });
  });

  // =========================================================================
  // 5. ADMIN DASHBOARD API (Users, Learning Times, Suspensions, Courses, MCQs)
  // =========================================================================
  app.get('/api/admin/overview', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const store = getStore();
    return res.json({
      metrics: opts.getQuotaSnapshot(),
      learningSessions: Object.values(store.learningSessions).sort((a, b) => b.minutesSpent - a.minutesSpent),
      suspensions: store.suspensions,
      attempts: store.attempts.slice(0, 100),
      certificates: store.certificates.slice(0, 100),
      courses: getAllCourses(),
      customQuestions: store.customQuestions,
      adminActions: store.adminActions.slice(0, 80),
      submissions: store.submissions.slice(0, 60),
      payments: store.payments.slice(0, 100),
      upiSubmissions: store.upiSubmissions.slice(0, 100),
      premiumMembers: Object.values(store.premiumMembers).slice(0, 100),
    });
  });

  app.post('/api/admin/suspensions/:id/remove', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({ reason: z.string().max(240).default('Cleared by administrator') }).safeParse(req.body);
    const store = getStore();
    const susp = store.suspensions.find((s) => s.id === req.params.id);
    if (!susp) return res.status(404).json({ error: 'Suspension record not found.' });
    susp.isActive = false;
    susp.liftedBy = admin.email || admin.uid;
    susp.liftedAt = new Date().toISOString();
    susp.adminReason = parsed.success ? parsed.data.reason : 'Cleared by administrator';
    const att = store.attempts.find((a) => a.id === susp.attemptId);
    if (att && att.status === 'suspended') {
      att.status = 'in_progress';
      att.violationCount = 0;
    }
    logAdminAction(admin.email || admin.uid, 'remove_suspension', susp.id, susp.adminReason);
    return res.json({ ok: true, suspension: susp });
  });

  app.post('/api/admin/courses', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({
      name: z.string().min(2).max(100),
      category: z.enum(['domain', 'language']),
      domainName: z.string().min(2).max(100),
      badge: z.string().min(1).max(3),
      round1PassMarks: z.number().int().min(1).max(20).default(12),
      round2PassMarks: z.number().int().min(1).max(25).default(20),
      round3PassMarks: z.number().int().min(1).max(50).default(30),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid course fields.' });

    const id = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const store = getStore();
    const newCourse = {
      id: `${parsed.data.category === 'language' ? 'lang-' : ''}${id}`,
      slug: id,
      category: parsed.data.category,
      name: parsed.data.name.trim(),
      domainName: parsed.data.domainName.trim(),
      badge: parsed.data.badge.toUpperCase(),
      topics: {
        r1: ['Fundamentals', 'Core Concepts', 'Workflows'],
        r2: ['Applied Skills', 'Troubleshooting', 'Best Practices'],
        r3: ['Architecture', 'Optimization', 'Production Systems'],
      },
      coreTerms: [parsed.data.name.trim(), parsed.data.domainName.trim(), 'Best Practices', 'Testing'],
      isActive: true,
      round1Questions: 20,
      round2Questions: 25,
      round3Questions: 50,
      round1PassMarks: parsed.data.round1PassMarks,
      round2PassMarks: parsed.data.round2PassMarks,
      round3PassMarks: parsed.data.round3PassMarks,
    };
    store.customCourses.unshift(newCourse);
    logAdminAction(admin.email || admin.uid, 'create_course', newCourse.id, `Added course ${newCourse.name}`);
    return res.json({ course: newCourse });
  });

  app.post('/api/admin/questions', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({
      courseId: z.string().min(1),
      round: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      topic: z.string().min(2).max(80),
      questionText: z.string().min(8).max(600),
      options: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1), z.string().min(1)]),
      correctIndex: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
      explanation: z.string().max(400).default(''),
      approvalStatus: z.enum(['draft', 'approved']).default('approved'),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid question payload.' });

    const q = {
      id: `cq-${Date.now()}-${crypto.randomInt(100, 999)}`,
      courseId: parsed.data.courseId,
      round: parsed.data.round,
      difficulty: (parsed.data.round === 1 ? 'Beginner' : parsed.data.round === 2 ? 'Intermediate' : 'Advanced') as 'Beginner' | 'Intermediate' | 'Advanced',
      topic: parsed.data.topic,
      questionText: parsed.data.questionText,
      options: parsed.data.options,
      correctIndex: parsed.data.correctIndex,
      explanation: parsed.data.explanation,
      marks: 1,
      approvalStatus: parsed.data.approvalStatus,
      isActive: true,
    };
    getStore().customQuestions.unshift(q);
    logAdminAction(admin.email || admin.uid, 'add_question', q.id, `${parsed.data.courseId} R${parsed.data.round}`);
    return res.json({ question: q });
  });

  app.post('/api/admin/questions/:id/approve', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const store = getStore();
    const q = store.customQuestions.find((x) => x.id === req.params.id);
    if (!q) return res.status(404).json({ error: 'Question not found.' });
    q.approvalStatus = 'approved';
    logAdminAction(admin.email || admin.uid, 'approve_question', q.id, 'Approved AI/draft MCQ');
    return res.json({ question: q });
  });

  app.post('/api/admin/ai/generate-questions', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    if (!opts.ai) return res.status(503).json({ error: 'Gemini API key not configured.' });
    const parsed = z.object({
      courseId: z.string().min(1),
      round: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      count: z.number().int().min(1).max(5).default(3),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid generation request.' });
    const course = getCourseById(parsed.data.courseId);
    if (!course) return res.status(404).json({ error: 'Course not found.' });

    try {
      opts.incrementAiCounter();
      const diff = parsed.data.round === 1 ? 'Beginner' : parsed.data.round === 2 ? 'Intermediate' : 'Advanced';
      const inter = await opts.ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: 'Generate accurate, unambiguous technical MCQ draft questions for administrator review. Return valid JSON only.',
        input: `Generate ${parsed.data.count} ${diff} MCQ questions strictly for "${course.name}" (${course.domainName}). Each item needs topic, questionText, options (array of 4 strings), correctIndex (0..3), and explanation.`,
        response_format: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  topic: { type: 'string' },
                  questionText: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['topic', 'questionText', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
        generation_config: { thinking_level: 'low' },
      });
      const json = JSON.parse(inter.output_text || '{}') as { questions?: Array<{ topic: string; questionText: string; options: string[]; correctIndex: number; explanation: string }> };
      const store = getStore();
      const drafts = (json.questions || []).filter((q) => q.options.length === 4).map((q) => {
        const item = {
          id: `aiq-${Date.now()}-${crypto.randomInt(100, 999)}`,
          courseId: course.id,
          round: parsed.data.round,
          difficulty: diff as 'Beginner' | 'Intermediate' | 'Advanced',
          topic: q.topic.slice(0, 80),
          questionText: q.questionText.slice(0, 500),
          options: q.options.slice(0, 4) as [string, string, string, string],
          correctIndex: Math.max(0, Math.min(3, q.correctIndex)) as 0 | 1 | 2 | 3,
          explanation: q.explanation.slice(0, 350),
          marks: 1,
          approvalStatus: 'draft' as const,
          isActive: true,
        };
        store.customQuestions.unshift(item);
        return item;
      });
      logAdminAction(admin.email || admin.uid, 'ai_generate_questions', course.id, `Generated ${drafts.length} draft MCQs for review`);
      return res.json({ drafts });
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Generation failed.' });
    }
  });

  app.post('/api/admin/certificates/:id/revoke', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const store = getStore();
    const cert = store.certificates.find((c) => c.id === req.params.id);
    if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
    cert.verificationStatus = cert.verificationStatus === 'valid' ? 'revoked' : 'valid';
    logAdminAction(admin.email || admin.uid, 'toggle_certificate_status', cert.certificateNumber, `Set to ${cert.verificationStatus}`);
    return res.json({ certificate: cert });
  });

  app.post('/api/admin/retake-lock/reset', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({ userId: z.string(), courseId: z.string(), round: z.union([z.literal(1), z.literal(2), z.literal(3)]) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid reset request.' });
    const store = getStore();
    for (const r of store.results) {
      if (r.userId === parsed.data.userId && r.courseId === parsed.data.courseId && r.round === parsed.data.round && !r.passed) {
        r.retakeEligibleAt = null;
      }
    }
    logAdminAction(admin.email || admin.uid, 'reset_retake_lock', `${parsed.data.courseId}-R${parsed.data.round}`, `Cleared 24h lock for ${parsed.data.userId}`);
    return res.json({ ok: true });
  });

  // =========================================================================
  // 6. CAREER INTELLIGENCE ENGINE (Gap Analyzer, Proof-of-Skill, Passport)
  // =========================================================================
  app.post('/api/ai/career-gap', async (req: Request, res: Response) => {
    const parsed = z.object({
      targetCareer: z.string().min(2).max(120),
      requiredSkills: z.array(z.string().max(100)).min(1).max(30),
      existingSkills: z.array(z.string().max(100)).max(40),
      education: z.string().max(200).default(''),
      experience: z.string().max(300).default(''),
      useAi: z.boolean().default(false),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Provide valid career gap inputs.' });

    const norm = (s: string) => s.trim().toLowerCase();
    const haveSet = new Set(parsed.data.existingSkills.map(norm));
    const matched = parsed.data.requiredSkills.filter((r) =>
      Array.from(haveSet).some((h) => h.includes(norm(r)) || norm(r).includes(h))
    );
    const missing = parsed.data.requiredSkills.filter((r) => !matched.includes(r));
    const readinessPct = Math.round((matched.length / parsed.data.requiredSkills.length) * 100);

    let aiSummary = '';
    if (parsed.data.useAi && opts.ai) {
      try {
        opts.incrementAiCounter();
        const inter = await opts.ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: 'Give a concise, honest 4-bullet career gap action plan. Never claim self-reported skills are verified.',
          input: `Target: ${parsed.data.targetCareer}. Education: ${parsed.data.education || 'B.Tech student'}. Self-reported skills: ${parsed.data.existingSkills.join(', ') || 'none'}. Missing required skills: ${missing.join(', ') || 'none'}.`,
          generation_config: { thinking_level: 'low' },
        });
        aiSummary = inter.output_text || '';
      } catch {
        aiSummary = '';
      }
    }

    return res.json({
      targetCareer: parsed.data.targetCareer,
      readinessPct,
      existingMatched: matched,
      missingSkills: missing,
      recommendedSkills: missing.slice(0, 5),
      proficiencyNote: 'Self-reported skills are NOT verified. Complete DEVLEARN Proof-of-Skill assignments or 3-round assessments to prove them.',
      aiSummary,
    });
  });

  app.post('/api/proof/evaluate', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    const parsed = z.object({
      skillId: z.string().min(1).max(100),
      skillName: z.string().min(1).max(120),
      careerId: z.string().min(1).max(100),
      githubUrl: z.string().max(300).default(''),
      liveUrl: z.string().max(300).default(''),
      notes: z.string().max(1500).default(''),
      fileName: z.string().max(160).default(''),
      quizScorePct: z.number().min(0).max(100).default(0),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid submission details.' });

    const validGithub = /^https:\/\/(www\.)?github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+/i.test(parsed.data.githubUrl.trim());
    const validLive = /^https?:\/\//i.test(parsed.data.liveUrl.trim());
    const hasNotes = parsed.data.notes.trim().length >= 40;
    const hasQuiz = parsed.data.quizScorePct >= 70;

    const rubricBreakdown = [
      { criterion: 'GitHub Repository Linked', met: validGithub, note: validGithub ? 'Valid GitHub repo format detected.' : 'Provide a public https://github.com/user/repo link.' },
      { criterion: 'Deployed / Demo URL or Artifact', met: validLive || Boolean(parsed.data.fileName), note: validLive || parsed.data.fileName ? 'Artifact/demo link recorded.' : 'Add a demo link or attach a file name.' },
      { criterion: 'Implementation Explanation (40+ chars)', met: hasNotes, note: hasNotes ? 'Architecture/approach summary provided.' : 'Explain how you built and tested your solution.' },
      { criterion: 'Skill Check Quiz (>= 70%)', met: hasQuiz, note: hasQuiz ? `Scored ${parsed.data.quizScorePct}% on quick quiz.` : 'Complete the embedded quiz with 70%+.' },
    ];
    const score = Math.round((rubricBreakdown.filter((r) => r.met).length / rubricBreakdown.length) * 100);

    let feedback = `Rubric check scored ${score}/100. Focus on completing any unmet checklist items below to strengthen your portfolio evidence.`;
    let evaluatorType: 'ai_assisted' | 'automated_rubric' = 'automated_rubric';

    if (opts.ai && hasNotes) {
      try {
        opts.incrementAiCounter();
        const inter = await opts.ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: 'Give 2 brief constructive sentences evaluating a student project submission description. Never claim independent verification.',
          input: `Skill: ${parsed.data.skillName}. Notes: ${parsed.data.notes.slice(0, 600)}. Rubric score: ${score}/100.`,
          generation_config: { thinking_level: 'low' },
        });
        if (inter.output_text) {
          feedback = inter.output_text.slice(0, 500);
          evaluatorType = 'ai_assisted';
        }
      } catch {
        // keep automated rubric feedback
      }
    }

    const submission = {
      id: `sub-${Date.now()}-${crypto.randomInt(100, 999)}`,
      userId: stu?.userId || 'guest',
      skillId: parsed.data.skillId,
      skillName: parsed.data.skillName,
      careerId: parsed.data.careerId,
      githubUrl: parsed.data.githubUrl.trim(),
      liveUrl: parsed.data.liveUrl.trim(),
      notes: parsed.data.notes.trim(),
      fileName: parsed.data.fileName.trim(),
      score,
      evaluatorType,
      feedback,
      rubricBreakdown,
      submittedAt: new Date().toISOString(),
    };
    getStore().submissions.unshift(submission);
    persistStore();

    return res.json({
      submission,
      disclaimer:
        evaluatorType === 'ai_assisted'
          ? 'AI-assisted & automated rubric feedback — NOT an independently verified assessment.'
          : 'Automated rubric check — NOT an independently verified assessment.',
    });
  });

  // Shareable Career Passport with Privacy Controls
  app.post('/api/passports', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required.' });

    const parsed = z.object({
      handle: z.string().min(3).max(40).regex(/^[a-z0-9-]+$/i),
      fullName: z.string().min(2).max(100),
      headline: z.string().max(160).default(''),
      careerGoals: z.string().max(400).default(''),
      githubUrl: z.string().max(300).default(''),
      linkedinUrl: z.string().max(300).default(''),
      resumeSummary: z.string().max(1200).default(''),
      demonstratedSkills: z.array(z.string().max(80)).max(30).default([]),
      projects: z.array(z.object({
        id: z.string().max(60),
        title: z.string().max(120),
        description: z.string().max(400),
        techStack: z.array(z.string().max(40)).max(10),
        githubUrl: z.string().max(300),
        liveUrl: z.string().max(300),
        verificationStatus: z.enum(['self_submitted', 'ai_assisted', 'verified']).default('self_submitted'),
      })).max(15).default([]),
      achievements: z.array(z.string().max(160)).max(15).default([]),
      privacy: z.object({
        isPublic: z.boolean(),
        showGoals: z.boolean(),
        showSkills: z.boolean(),
        showProjects: z.boolean(),
        showCertificates: z.boolean(),
        showResume: z.boolean(),
      }),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Use letters, numbers, or hyphens for your passport handle.' });

    const store = getStore();
    const handle = parsed.data.handle.toLowerCase();
    const existing = store.passports[handle];
    if (existing && existing.userId !== stu.userId) {
      return res.status(409).json({ error: 'That handle is already taken. Try another.' });
    }

    const userCertNums = store.certificates
      .filter((c) => c.userId === stu.userId && c.verificationStatus === 'valid')
      .map((c) => c.certificateNumber);

    const record: StoredPassport = {
      ...parsed.data,
      handle,
      userId: stu.userId,
      certificateNumbers: userCertNums,
      updatedAt: new Date().toISOString(),
    };
    store.passports[handle] = record;
    persistStore();
    return res.json({ passport: record });
  });

  app.get('/api/passports/:handle', (req: Request, res: Response) => {
    const handle = String(req.params.handle || '').toLowerCase();
    const store = getStore();
    const p = store.passports[handle];
    if (!p || !p.privacy.isPublic) {
      return res.status(404).json({ error: 'Public career passport not found or set to private.' });
    }
    const certs = p.privacy.showCertificates
      ? store.certificates
          .filter((c) => p.certificateNumbers.includes(c.certificateNumber) && c.verificationStatus === 'valid')
          .map((c) => ({
            certificateNumber: c.certificateNumber,
            courseName: c.courseName,
            certificateType: c.certificateType,
            completionDate: c.completionDate,
          }))
      : [];

    return res.json({
      passport: {
        handle: p.handle,
        fullName: p.fullName,
        headline: p.headline,
        githubUrl: p.githubUrl,
        linkedinUrl: p.linkedinUrl,
        careerGoals: p.privacy.showGoals ? p.careerGoals : '',
        demonstratedSkills: p.privacy.showSkills ? p.demonstratedSkills : [],
        projects: p.privacy.showProjects ? p.projects : [],
        resumeSummary: p.privacy.showResume ? p.resumeSummary : '',
        achievements: p.achievements,
        certificates: certs,
        updatedAt: p.updatedAt,
      },
    });
  });

  // =========================================================================
  // 7. RAZORPAY ₹9/DAY PREMIUM PAYMENTS (Server-computed price & HMAC verify)
  // =========================================================================
  const PRICE_PER_DAY_INR = 9;
  const PRICE_PER_DAY_PAISE = PRICE_PER_DAY_INR * 100;
  const PREMIUM_PLANS = [
    { id: 'day-1', label: '1 Day Trial Pass', days: 1, amountInr: 9, tag: 'Flexible' },
    { id: 'day-7', label: '7 Days Sprint', days: 7, amountInr: 63, tag: 'Weekly' },
    { id: 'day-30', label: '30 Days Pro Pass', days: 30, amountInr: 270, tag: 'Popular' },
    { id: 'day-90', label: '90 Days Semester Pass', days: 90, amountInr: 810, tag: 'Best Focus' },
  ];

  const activateOrExtendPremium = (order: StoredPaymentOrder, razorpayPaymentId: string) => {
    const store = getStore();
    // Idempotency guard: prevent replaying the same payment ID twice
    if (order.status === 'verified') return store.premiumMembers[order.userId] || null;
    const duplicate = store.payments.some(
      (p) => p.id !== order.id && p.razorpayPaymentId === razorpayPaymentId && p.status === 'verified'
    );
    if (duplicate) return null;

    const nowMs = Date.now();
    const existing = store.premiumMembers[order.userId];
    const baseMs =
      existing && new Date(existing.expiresAt).getTime() > nowMs
        ? new Date(existing.expiresAt).getTime()
        : nowMs;
    const nextExpiresAt = new Date(baseMs + order.days * 24 * 60 * 60 * 1000).toISOString();

    order.status = 'verified';
    order.razorpayPaymentId = razorpayPaymentId;
    order.verifiedAt = new Date(nowMs).toISOString();

    const membership = {
      userId: order.userId,
      userEmail: order.userEmail || existing?.userEmail || '',
      userName: order.userName || existing?.userName || 'Student',
      isPremium: true,
      expiresAt: nextExpiresAt,
      totalDaysPurchased: (existing?.totalDaysPurchased || 0) + order.days,
      lastPaymentId: razorpayPaymentId,
      updatedAt: new Date(nowMs).toISOString(),
    };
    store.premiumMembers[order.userId] = membership;
    persistStore();
    return membership;
  };

  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const configured = Boolean(keyId && keySecret);
    return res.json({
      configured,
      currency: 'INR',
      pricePerDayInr: PRICE_PER_DAY_INR,
      plans: PREMIUM_PLANS,
      // Publishable key ID only — NEVER expose RAZORPAY_KEY_SECRET or RAZORPAY_WEBHOOK_SECRET!
      keyId: configured ? keyId : null,
      merchantName: 'DEVLEARN by SharifShaik',
      supportContact: '9052257955',
      supportEmail: 'sharifshaik2409@gmail.com',
    });
  });

  app.get('/api/payments/status', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.json({ isPremium: false, expiresAt: null, daysRemaining: 0, payments: [] });

    const store = getStore();
    const member = store.premiumMembers[stu.userId];
    const now = Date.now();
    const expMs = member ? new Date(member.expiresAt).getTime() : 0;
    const active = Boolean(member && expMs > now);
    const daysRemaining = active ? Math.ceil((expMs - now) / (24 * 60 * 60 * 1000)) : 0;

    const myPayments = store.payments
      .filter((p) => p.userId === stu.userId)
      .slice(0, 20)
      .map((p) => ({
        id: p.id,
        razorpayOrderId: p.razorpayOrderId,
        razorpayPaymentId: p.razorpayPaymentId || null,
        days: p.days,
        amountInr: p.amountInr,
        status: p.status,
        createdAt: p.createdAt,
        verifiedAt: p.verifiedAt || null,
      }));

    return res.json({
      isPremium: active,
      expiresAt: active ? member!.expiresAt : null,
      daysRemaining,
      totalDaysPurchased: member?.totalDaysPurchased || 0,
      payments: myPayments,
    });
  });

  app.post('/api/payments/razorpay/order', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required to start checkout.' });

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keyId || !keySecret) {
      return res.status(503).json({
        error:
          'Razorpay live payment keys are not configured on the server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings > Secrets to enable approved payments.',
      });
    }

    const parsed = z.object({ days: z.number().int().min(1).max(365) }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Choose between 1 and 365 days.' });
    }

    // Amount is ALWAYS computed server-side at ₹9/day (900 paise/day) — never trusted from client
    const days = parsed.data.days;
    const amountInr = days * PRICE_PER_DAY_INR;
    const amountPaise = days * PRICE_PER_DAY_PAISE;
    const receipt = `dl_${Date.now()}_${crypto.randomInt(1000, 9999)}`;

    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt,
          notes: {
            userId: stu.userId,
            days: String(days),
            plan: `DEVLEARN Premium (${days} days @ INR ${PRICE_PER_DAY_INR}/day)`,
          },
        }),
      });
      const rzpData = (await rzpRes.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
      if (!rzpRes.ok || !rzpData.id) {
        return res.status(502).json({
          error: rzpData.error?.description || 'Unable to create Razorpay order right now.',
        });
      }

      const orderRecord: StoredPaymentOrder = {
        id: `pay-${Date.now()}-${crypto.randomInt(100, 999)}`,
        razorpayOrderId: rzpData.id,
        userId: stu.userId,
        userEmail: stu.email,
        userName: stu.displayName,
        days,
        amountInr,
        amountPaise,
        currency: 'INR',
        status: 'created',
        createdAt: new Date().toISOString(),
      };
      getStore().payments.unshift(orderRecord);
      persistStore();

      return res.json({
        orderId: rzpData.id,
        amountPaise,
        amountInr,
        currency: 'INR',
        days,
        keyId,
        prefillName: stu.displayName,
        prefillEmail: stu.email,
      });
    } catch {
      return res.status(502).json({ error: 'Network error connecting to Razorpay.' });
    }
  });

  app.post('/api/payments/razorpay/verify', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required.' });

    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keySecret) {
      return res.status(503).json({ error: 'Razorpay verification secret is not configured on the server.' });
    }

    const parsed = z.object({
      razorpay_order_id: z.string().min(4).max(100),
      razorpay_payment_id: z.string().min(4).max(100),
      razorpay_signature: z.string().min(16).max(256),
    }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid payment verification payload.' });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const a = Buffer.from(razorpay_signature, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ error: 'Payment signature verification failed. Potential tampering blocked.' });
    }

    const store = getStore();
    const order = store.payments.find((p) => p.razorpayOrderId === razorpay_order_id);
    if (!order || order.userId !== stu.userId) {
      return res.status(404).json({ error: 'Matching order not found for this account.' });
    }

    const membership = activateOrExtendPremium(order, razorpay_payment_id);
    if (!membership) {
      return res.status(409).json({ error: 'Payment ID was already verified and cannot be reused.' });
    }

    return res.json({
      verified: true,
      isPremium: true,
      expiresAt: membership.expiresAt,
      daysAdded: order.days,
      paymentId: razorpay_payment_id,
    });
  });

  app.post('/api/payments/razorpay/webhook', (req: Request, res: Response) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!webhookSecret) return res.status(503).json({ error: 'Webhook secret not configured.' });

    const sig = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!sig || !rawBody) return res.status(400).json({ error: 'Missing webhook signature or payload.' });

    const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    try {
      const event = req.body as {
        event?: string;
        payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } };
      };
      if (event.event === 'payment.captured' || event.event === 'order.paid') {
        const entity = event.payload?.payment?.entity;
        if (entity?.order_id && entity?.id) {
          const order = getStore().payments.find((p) => p.razorpayOrderId === entity.order_id);
          if (order && order.status !== 'verified') {
            activateOrExtendPremium(order, entity.id);
          }
        }
      }
      return res.json({ received: true });
    } catch {
      return res.status(400).json({ error: 'Invalid webhook event body.' });
    }
  });

  // =========================================================================
  // 8. DIRECT UPI QR PAYMENT VERIFICATION (9052257955-2@ibl)
  //    Validates 12-digit UTR or 23-char mixed alphanumeric Transaction ID,
  //    blocks duplicates/fake patterns, queues for SharifShaik Admin bank audit.
  // =========================================================================
  const UPI_ID = '9052257955-2@ibl';
  const UPI_PAYEE_NAME = 'SHAIK MAHMAD SHARIF';

  function validateUpiReferenceId(raw: string): { ok: true; clean: string; type: 'utr_12' | 'txn_23' } | { ok: false; error: string } {
    const clean = raw.replace(/\s+/g, '').toUpperCase();
    if (!clean) return { ok: false, error: 'Please enter your 12-digit UPI Reference ID or 23-character Transaction ID.' };

    // 1. Check 12-digit numeric UPI Reference ID (UTR)
    if (/^\d{12}$/.test(clean)) {
      const allSame = /^(\d)\1{11}$/.test(clean);
      const seqAsc = '01234567890123456789'.includes(clean);
      const seqDesc = '98765432109876543210'.includes(clean);
      const freq = new Map<string, number>();
      for (const ch of clean) freq.set(ch, (freq.get(ch) || 0) + 1);
      const maxRepeat = Math.max(...Array.from(freq.values()));
      if (allSame || seqAsc || seqDesc || maxRepeat >= 8) {
        return {
          ok: false,
          error: 'Invalid or suspicious UPI Reference ID detected. Repeated or sequential numbers are rejected. Submit your real bank UTR to avoid suspension.',
        };
      }
      return { ok: true, clean, type: 'utr_12' };
    }

    // 2. Check 23-character alphanumeric Transaction ID (MUST mix letters AND numbers)
    if (/^[A-Z0-9]{23}$/.test(clean)) {
      const hasLetter = /[A-Z]/.test(clean);
      const hasDigit = /\d/.test(clean);
      if (!hasLetter || !hasDigit) {
        return {
          ok: false,
          error: 'A 23-character Transaction ID must contain a mix of both letters and numbers.',
        };
      }
      if (/(.)\1{5,}/.test(clean)) {
        return {
          ok: false,
          error: 'Invalid Transaction ID pattern (too many repeated characters). Submit the genuine ID from your PhonePe/UPI receipt.',
        };
      }
      const uniqueChars = new Set(clean.split('')).size;
      if (uniqueChars < 6) {
        return {
          ok: false,
          error: 'Invalid Transaction ID entropy. Enter the genuine 23-character Transaction ID from your payment app.',
        };
      }
      return { ok: true, clean, type: 'txn_23' };
    }

    return {
      ok: false,
      error: `Entered ID has ${clean.length} characters. Provide either an exact 12-digit numeric UPI Reference ID (UTR) or an exact 23-character Transaction ID mixing letters and numbers.`,
    };
  }

  app.get('/api/payments/upi/mine', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.json({ submissions: [] });
    const list = getStore().upiSubmissions.filter((u) => u.userId === stu.userId).slice(0, 20);
    return res.json({ submissions: list, upiId: UPI_ID, payeeName: UPI_PAYEE_NAME });
  });

  app.post('/api/payments/upi/submit', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) {
      return res.status(401).json({ error: 'Please sign in first to submit and store your payment verification.' });
    }

    const activeSusp = getActiveSuspension(stu.userId);
    if (activeSusp) {
      return res.status(423).json({
        error: 'Your account is currently suspended. Contact SharifShaik (9052257955) for review.',
        suspension: activeSusp,
      });
    }

    const parsed = z.object({
      referenceId: z.string().min(1).max(60),
      days: z.number().int().min(1).max(365).default(1),
      confirmedGenuine: z.literal(true),
    }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please confirm you are genuine and enter a valid payment reference ID.' });
    }

    const check = validateUpiReferenceId(parsed.data.referenceId);
    if (!check.ok) {
      return res.status(400).json({ verified: false, error: check.error });
    }

    const store = getStore();
    const duplicate = store.upiSubmissions.some((s) => s.referenceId === check.clean);
    if (duplicate) {
      return res.status(409).json({
        verified: false,
        error: 'This UPI Reference / Transaction ID has already been submitted. Reusing payment IDs is blocked and flagged for review.',
      });
    }

    const days = parsed.data.days;
    const amountInr = days * PRICE_PER_DAY_INR;
    const submission: StoredUpiSubmission = {
      id: `upi-${Date.now()}-${crypto.randomInt(100, 999)}`,
      userId: stu.userId,
      userEmail: stu.email,
      userName: stu.displayName,
      referenceId: check.clean,
      referenceType: check.type,
      upiId: UPI_ID,
      days,
      amountInr,
      status: 'pending_review',
      submittedAt: new Date().toISOString(),
    };
    store.upiSubmissions.unshift(submission);
    persistStore();

    // Sign a short-lived exam launch pass (15 min) so the student can proceed to the 1:15 countdown + fullscreen gate
    // Note: Permanent Premium membership is granted ONLY after Razorpay HMAC verification OR SharifShaik Admin approval!
    const launchPayload = Buffer.from(
      JSON.stringify({ uid: stu.userId, subId: submission.id, exp: Date.now() + 15 * 60 * 1000 })
    ).toString('base64url');
    const launchSig = crypto.createHmac('sha256', TOKEN_SECRET).update(launchPayload).digest('base64url');

    return res.json({
      verified: true,
      status: 'pending_review',
      referenceType: check.type,
      submission,
      examLaunchPass: `${launchPayload}.${launchSig}`,
      message: `Successfully received (${check.type === 'utr_12' ? '12-digit UPI Reference ID' : '23-character Transaction ID'} passed backend checks). Final bank settlement will be confirmed by SharifShaik — fraudulent submissions result in account suspension.`,
    });
  });

  app.post('/api/admin/upi/:id/review', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({
      decision: z.enum(['approve', 'reject_suspend']),
      note: z.string().max(240).default(''),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid review decision.' });

    const store = getStore();
    const sub = store.upiSubmissions.find((u) => u.id === req.params.id);
    if (!sub) return res.status(404).json({ error: 'UPI submission not found.' });

    const nowMs = Date.now();
    sub.reviewedBy = admin.email || admin.uid;
    sub.reviewedAt = new Date(nowMs).toISOString();
    sub.adminNote = parsed.data.note;

    if (parsed.data.decision === 'approve') {
      sub.status = 'approved';
      const existing = store.premiumMembers[sub.userId];
      const baseMs = existing && new Date(existing.expiresAt).getTime() > nowMs ? new Date(existing.expiresAt).getTime() : nowMs;
      store.premiumMembers[sub.userId] = {
        userId: sub.userId,
        userEmail: sub.userEmail || existing?.userEmail || '',
        userName: sub.userName || existing?.userName || 'Student',
        isPremium: true,
        expiresAt: new Date(baseMs + sub.days * 24 * 60 * 60 * 1000).toISOString(),
        totalDaysPurchased: (existing?.totalDaysPurchased || 0) + sub.days,
        lastPaymentId: sub.referenceId,
        updatedAt: new Date(nowMs).toISOString(),
      };
      logAdminAction(admin.email || admin.uid, 'upi_approve', sub.referenceId, `Approved ₹${sub.amountInr} (${sub.days}d) for ${sub.userName}`);
      return res.json({ ok: true, submission: sub });
    }

    // Reject & suspend fraudulent user account for 30 days
    sub.status = 'rejected_suspended';
    store.suspensions.unshift({
      id: `susp-upi-${nowMs}-${crypto.randomInt(100, 999)}`,
      userId: sub.userId,
      userEmail: sub.userEmail,
      userName: sub.userName,
      attemptId: sub.id,
      courseId: 'payment-fraud',
      courseName: 'Payment Integrity Check',
      round: 1,
      reason: `Rejected UPI payment reference (${sub.referenceId}): ${parsed.data.note || 'Not found in PhonePe/bank statement'}`,
      suspendedAt: new Date(nowMs).toISOString(),
      suspensionUntil: new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString(),
      isActive: true,
    });
    logAdminAction(admin.email || admin.uid, 'upi_reject_suspend', sub.referenceId, `Suspended ${sub.userName} for invalid payment reference`);
    return res.json({ ok: true, submission: sub });
  });
}
