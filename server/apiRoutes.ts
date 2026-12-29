import { Express, Request, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import type { GoogleGenAI } from '@google/genai';
import {
  computeAchievementLevel,
  findQuestionById,
  formatIstDate,
  formatIstTime,
  generateCertificateNumber,
  getActiveSuspension,
  getAllCourses,
  getApprovedQuestionsForCourse,
  getBestPassedResult,
  getCertConfig,
  getCourseById,
  getRetakeLock,
  getRoundMeta,
  getStore,
  hasPassedRound,
  hashPassword,
  logAdminAction,
  maskPublicName,
  persistStore,
  sanitizeQuestion,
  updateCertConfig,
  verifyPasswordHash,
  type StoredAttempt,
  type StoredCertificate,
  type StoredPassport,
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

export function verifyAdminToken(token: string): { email: string } | null {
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

  // WinAnsi-safe ASCII sanitizer for pdf-lib StandardFonts
  const safePdfText = (input: string) =>
    String(input || '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u00B7/g, '|')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const resolvePublicBaseUrl = (req: Request): string => {
    const envBase = process.env.APP_URL || process.env.PUBLIC_APP_URL;
    if (envBase) return envBase.replace(/\/+$/, '');
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000').split(',')[0].trim();
    return `${proto}://${host}`;
  };

  app.post('/api/certificates/issue', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) return res.status(401).json({ error: 'Student identity required.' });

    const parsed = z.object({
      courseId: z.string().min(1),
      certificateType: z.enum(['round_1', 'round_2', 'round_3', 'full']),
      certificateName: z.string().min(2).max(100),
      publicConsent: z.boolean().optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter your full certificate name (2–100 characters).' });
    }

    const course = getCourseById(parsed.data.courseId);
    if (!course) return res.status(404).json({ error: 'Course not found.' });

    const { certificateType, certificateName, publicConsent } = parsed.data;
    const cfg = getCertConfig();
    const r1 = getBestPassedResult(stu.userId, course.id, 1);
    const r2 = getBestPassedResult(stu.userId, course.id, 2);
    const r3 = getBestPassedResult(stu.userId, course.id, 3);

    if (certificateType === 'round_1' && !r1) return res.status(403).json({ error: 'Pass Round 1 first.' });
    if (certificateType === 'round_2' && !r2) return res.status(403).json({ error: 'Pass Round 2 first.' });
    if (certificateType === 'round_3' && !r3) return res.status(403).json({ error: 'Pass Round 3 first.' });
    if (certificateType === 'full' && (!r1 || !r2 || !r3)) {
      return res.status(403).json({ error: 'Pass all three examination rounds before issuing the final certificate.' });
    }

    const single = certificateType === 'round_1' ? r1 : certificateType === 'round_2' ? r2 : certificateType === 'round_3' ? r3 : undefined;
    const obtainedMarks = single
      ? single.score
      : (r1?.score || 0) + (r2?.score || 0) + (r3?.score || 0);
    const maximumMarks = single
      ? single.totalQuestions
      : (r1?.totalQuestions || 0) + (r2?.totalQuestions || 0) + (r3?.totalQuestions || 0);
    const percentage = maximumMarks > 0 ? Math.round((obtainedMarks / maximumMarks) * 1000) / 10 : 0;

    if (percentage < cfg.passingPct) {
      return res.status(403).json({ error: `Minimum passing percentage required is ${cfg.passingPct}%.` });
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
      existing.certificateName = certificateName.trim();
      if (typeof publicConsent === 'boolean') existing.publicConsent = publicConsent;
      persistStore();
      return res.json({ certificate: existing, duplicatePrevented: true });
    }

    const now = new Date();
    const issueDateIst = formatIstDate(now);
    const completionTimeIst = formatIstTime(now);
    const incorrectAnswers = single
      ? single.incorrectCount
      : (r1?.incorrectCount || 0) + (r2?.incorrectCount || 0) + (r3?.incorrectCount || 0);
    const correctAnswers = single
      ? single.correctCount
      : (r1?.correctCount || 0) + (r2?.correctCount || 0) + (r3?.correctCount || 0);
    const unansweredQuestions = Math.max(0, maximumMarks - correctAnswers - incorrectAnswers);
    const examTitle =
      certificateType === 'full'
        ? `${course.name} — Complete 3-Round Certification`
        : `${course.name} — Round ${certificateType === 'round_1' ? '1 (Fundamentals)' : certificateType === 'round_2' ? '2 (Intermediate)' : '3 (Mastery)'}`;

    const cert: StoredCertificate = {
      id: `cert-${Date.now()}-${crypto.randomInt(100, 999)}`,
      certificateNumber: generateCertificateNumber(certificateType),
      certificateType,
      userId: stu.userId,
      courseId: course.id,
      courseName: course.name,
      domainName: course.domainName,
      certificateName: certificateName.trim(),
      completionDate: issueDateIst,
      round1Score: r1 ? `${r1.score} / ${r1.totalQuestions} (${Math.round(r1.percentage)}%)` : undefined,
      round2Score: r2 ? `${r2.score} / ${r2.totalQuestions} (${Math.round(r2.percentage)}%)` : undefined,
      round3Score: r3 ? `${r3.score} / ${r3.totalQuestions} (${Math.round(r3.percentage)}%)` : undefined,
      singleRoundScore: single ? `${single.score} / ${single.totalQuestions} (${Math.round(single.percentage)}%)` : undefined,
      singleRoundQuestions: single?.totalQuestions,
      verificationStatus: 'valid',
      authorizedSignature: cfg.authorizedSignature,
      createdAt: now.toISOString(),
      publicConsent: publicConsent !== false,
      achievementLevel: computeAchievementLevel(percentage, cfg),
      obtainedMarks,
      maximumMarks,
      percentage,
      incorrectAnswers,
      unansweredQuestions,
      examTitle,
      completionTimeIst,
      issueDateIst,
      issuingPlatform: cfg.organizationName || 'NEXORA',
      attemptId: single?.attemptId || r3?.attemptId || r2?.attemptId || r1?.attemptId,
    };
    store.certificates.unshift(cert);
    persistStore();

    return res.status(201).json({ certificate: cert });
  });

  // Public Certificate Verification (zero private user PII exposed; respects publicConsent!)
  app.get('/api/certificates/verify/:certNumber', (req: Request, res: Response) => {
    const num = String(req.params.certNumber || '').trim().toUpperCase();
    const store = getStore();
    const cert = store.certificates.find((c) => c.certificateNumber.toUpperCase() === num);
    if (!cert) {
      return res.status(404).json({
        valid: false,
        status: 'not_found',
        error: 'Certificate ID not found.',
      });
    }

    const consentAllowed = cert.publicConsent !== false;
    const isValid = cert.verificationStatus === 'valid';
    const pct = typeof cert.percentage === 'number' ? cert.percentage : undefined;
    const achievement = cert.achievementLevel || (pct !== undefined ? computeAchievementLevel(pct) : undefined);

    return res.json({
      valid: isValid,
      status: isValid ? 'valid' : 'revoked',
      certificate: {
        certificateNumber: cert.certificateNumber,
        certificateType: cert.certificateType,
        certificateName: consentAllowed ? cert.certificateName : maskPublicName(cert.certificateName),
        privacyMasked: !consentAllowed,
        courseName: cert.courseName,
        examTitle: cert.examTitle || cert.courseName,
        domainName: cert.domainName,
        completionDate: cert.issueDateIst || cert.completionDate,
        completionTimeIst: cert.completionTimeIst,
        achievementLevel: achievement,
        obtainedMarks: consentAllowed ? cert.obtainedMarks : undefined,
        maximumMarks: consentAllowed ? cert.maximumMarks : undefined,
        percentage: consentAllowed ? pct : undefined,
        round1Score: consentAllowed ? cert.round1Score : undefined,
        round2Score: consentAllowed ? cert.round2Score : undefined,
        round3Score: consentAllowed ? cert.round3Score : undefined,
        singleRoundScore: consentAllowed ? cert.singleRoundScore : undefined,
        verificationStatus: cert.verificationStatus,
        authorizedSignature: cert.authorizedSignature,
        issuingPlatform: cert.issuingPlatform || 'DEVLEARN',
      },
    });
  });

  // Real Server-Side A4-Landscape Certificate PDF with Embedded PNG QR Code (zero Gemini calls!)
  app.get('/api/certificates/:certNumber/pdf', async (req: Request, res: Response) => {
    try {
      const num = String(req.params.certNumber || '').trim().toUpperCase();
      const store = getStore();
      const cert = store.certificates.find((c) => c.certificateNumber.toUpperCase() === num);
      if (!cert) return res.status(404).json({ error: 'Certificate not found.' });

      const baseUrl = resolvePublicBaseUrl(req);
      const verifyUrl = `${baseUrl}/#/verify-certificate/${encodeURIComponent(cert.certificateNumber)}`;
      const qrPngBuffer = await QRCode.toBuffer(verifyUrl, {
        type: 'png',
        width: 240,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: { dark: '#0F172A', light: '#FFFFFF' },
      });

      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([841.89, 595.28]); // A4 Landscape
      const { width, height } = page.getSize();
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);
      const qrImage = await pdfDoc.embedPng(qrPngBuffer);

      const brand = safePdfText(cert.issuingPlatform || 'DEVLEARN').toUpperCase();
      const isValid = cert.verificationStatus === 'valid';

      // Crisp ivory/white executive background with deep indigo frame
      page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.985, 0.988, 0.996) });
      // Top navy-indigo accent ribbon
      page.drawRectangle({ x: 0, y: height - 18, width, height: 18, color: rgb(0.11, 0.14, 0.36) });
      page.drawRectangle({ x: 0, y: 0, width, height: 14, color: rgb(0.31, 0.27, 0.90) });
      // Double decorative border
      page.drawRectangle({
        x: 28,
        y: 30,
        width: width - 56,
        height: height - 64,
        borderColor: rgb(0.15, 0.19, 0.45),
        borderWidth: 2.2,
      });
      page.drawRectangle({
        x: 36,
        y: 38,
        width: width - 72,
        height: height - 80,
        borderColor: rgb(0.76, 0.62, 0.22),
        borderWidth: 1,
      });

      const drawCentered = (text: string, y: number, size: number, font = fontReg, color = rgb(0.09, 0.11, 0.2)) => {
        const clean = safePdfText(text);
        const w = font.widthOfTextAtSize(clean, size);
        page.drawText(clean, { x: (width - w) / 2, y, size, font, color });
      };

      // Subtle watermark if revoked
      if (!isValid) {
        drawCentered('REVOKED', height / 2 - 20, 96, fontBold, rgb(0.92, 0.82, 0.82));
      }

      // Header Brand
      drawCentered(brand, height - 86, 28, fontBold, rgb(0.11, 0.14, 0.36));
      drawCentered('THE NEXT STEP STARTS HERE.', height - 104, 9.5, fontBold, rgb(0.31, 0.27, 0.90));

      // Decorative separator line
      page.drawLine({
        start: { x: 260, y: height - 118 },
        end: { x: width - 260, y: height - 118 },
        thickness: 1.2,
        color: rgb(0.76, 0.62, 0.22),
      });

      // Certificate Title
      drawCentered('CERTIFICATE OF ACHIEVEMENT', height - 154, 24, fontBold, rgb(0.08, 0.11, 0.24));
      drawCentered('THIS IS TO PROUDLY CERTIFY THAT', height - 186, 10.5, fontReg, rgb(0.35, 0.39, 0.48));

      // Student Name
      const displayName = cert.certificateName || 'Verified Learner';
      const nameSize = displayName.length > 28 ? 28 : 34;
      drawCentered(displayName, height - 232, nameSize, fontBold, rgb(0.06, 0.09, 0.18));
      page.drawLine({
        start: { x: 180, y: height - 246 },
        end: { x: width - 180, y: height - 246 },
        thickness: 0.9,
        color: rgb(0.65, 0.69, 0.78),
      });

      drawCentered('has successfully completed the proctored skill assessment for', height - 274, 11.5, fontReg, rgb(0.3, 0.34, 0.44));
      drawCentered(cert.courseName || 'Skill Assessment', height - 308, 22, fontBold, rgb(0.31, 0.27, 0.90));

      const roundDesc =
        cert.certificateType === 'full'
          ? 'Complete 3-Round Master Certification'
          : `Round ${cert.certificateType === 'round_1' ? '1 - Fundamentals' : cert.certificateType === 'round_2' ? '2 - Intermediate' : '3 - Mastery'} | ${cert.domainName || 'Engineering'}`;
      drawCentered(roundDesc, height - 332, 11, fontReg, rgb(0.32, 0.36, 0.45));

      // Achievement Badge Box
      const pctLabel = typeof cert.percentage === 'number' ? `${cert.percentage}%` : '';
      const achText = cert.achievementLevel
        ? `ACHIEVEMENT: ${cert.achievementLevel}${pctLabel ? ` (${pctLabel})` : ''}`
        : `STATUS: ${isValid ? 'VERIFIED PASS' : 'REVOKED'}`;
      const badgeW = 310;
      const badgeX = (width - badgeW) / 2;
      page.drawRectangle({
        x: badgeX,
        y: height - 376,
        width: badgeW,
        height: 28,
        color: isValid ? rgb(0.93, 0.95, 1) : rgb(0.99, 0.92, 0.92),
        borderColor: isValid ? rgb(0.31, 0.27, 0.90) : rgb(0.8, 0.2, 0.2),
        borderWidth: 1,
      });
      drawCentered(achText, height - 366, 10.5, fontBold, isValid ? rgb(0.2, 0.19, 0.6) : rgb(0.7, 0.15, 0.15));

      // Score Breakdown Summary Line
      const scoreSummary =
        cert.certificateType === 'full'
          ? [cert.round1Score && `R1: ${cert.round1Score}`, cert.round2Score && `R2: ${cert.round2Score}`, cert.round3Score && `R3: ${cert.round3Score}`]
              .filter(Boolean)
              .join('   |   ')
          : cert.singleRoundScore
          ? `Score Achieved: ${cert.singleRoundScore}`
          : '';
      if (scoreSummary) {
        drawCentered(scoreSummary, height - 404, 10.5, fontBold, rgb(0.15, 0.18, 0.28));
      }

      // Footer Left: Issue Date & Certificate ID
      const dateStr = cert.issueDateIst || cert.completionDate;
      page.drawText('ISSUED ON (IST)', { x: 66, y: 128, size: 8.5, font: fontBold, color: rgb(0.45, 0.49, 0.58) });
      page.drawText(safePdfText(dateStr), { x: 66, y: 112, size: 11.5, font: fontBold, color: rgb(0.09, 0.11, 0.2) });
      if (cert.completionTimeIst) {
        page.drawText(safePdfText(cert.completionTimeIst), { x: 66, y: 97, size: 8.5, font: fontReg, color: rgb(0.42, 0.46, 0.55) });
      }
      page.drawText('CERTIFICATE ID', { x: 66, y: 74, size: 8.5, font: fontBold, color: rgb(0.45, 0.49, 0.58) });
      page.drawText(safePdfText(cert.certificateNumber), { x: 66, y: 58, size: 10.5, font: fontMono, color: rgb(0.31, 0.27, 0.90) });

      // Footer Center: Authorized Signature
      const sigName = safePdfText(cert.authorizedSignature || 'Sharif Shaik');
      const sigW = fontBold.widthOfTextAtSize(sigName, 16);
      page.drawText(sigName, { x: (width - sigW) / 2, y: 104, size: 16, font: fontBold, color: rgb(0.11, 0.14, 0.36) });
      page.drawLine({
        start: { x: width / 2 - 90, y: 94 },
        end: { x: width / 2 + 90, y: 94 },
        thickness: 0.9,
        color: rgb(0.45, 0.49, 0.58),
      });
      drawCentered('Authorized Signatory & Founder', 80, 9, fontReg, rgb(0.38, 0.42, 0.5));
      drawCentered(`${brand} Examination Board`, 66, 8.5, fontBold, rgb(0.25, 0.29, 0.4));

      // Footer Right: Embedded Scannable QR Code
      const qrSize = 92;
      const qrX = width - 66 - qrSize;
      const qrY = 66;
      page.drawRectangle({
        x: qrX - 5,
        y: qrY - 5,
        width: qrSize + 10,
        height: qrSize + 10,
        color: rgb(1, 1, 1),
        borderColor: rgb(0.75, 0.78, 0.85),
        borderWidth: 0.9,
      });
      page.drawImage(qrImage, { x: qrX, y: qrY, width: qrSize, height: qrSize });
      const scanText = 'SCAN TO VERIFY';
      const scanW = fontBold.widthOfTextAtSize(scanText, 7.5);
      page.drawText(scanText, { x: qrX + (qrSize - scanW) / 2, y: 50, size: 7.5, font: fontBold, color: rgb(0.31, 0.27, 0.90) });

      const pdfBytes = await pdfDoc.save();
      const safePart = (s: string) =>
        safePdfText(s)
          .replace(/[^A-Za-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 40) || 'Certificate';
      const fileName = `${safePart(cert.certificateName)}_${safePart(cert.courseName)}_Certificate.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'no-store');
      return res.send(Buffer.from(pdfBytes));
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to generate certificate PDF.' });
    }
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

  app.get('/api/admin/certificates/config', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    return res.json({ config: getCertConfig() });
  });

  app.post('/api/admin/certificates/config', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({
      passingPct: z.number().min(30).max(95).optional(),
      excellentMin: z.number().min(75).max(100).optional(),
      veryGoodMin: z.number().min(60).max(95).optional(),
      goodMin: z.number().min(45).max(90).optional(),
      authorizedSignature: z.string().min(2).max(80).optional(),
      organizationName: z.string().min(2).max(40).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid certificate threshold configuration.' });
    const next = updateCertConfig(parsed.data);
    logAdminAction(admin.email || admin.uid, 'update_cert_config', 'cert_config', `Updated passing=${next.passingPct}%, org=${next.organizationName}`);
    return res.json({ config: next });
  });

  app.post('/api/admin/certificates/:id/revoke', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({ reason: z.string().max(240).optional() }).safeParse(req.body || {});
    const store = getStore();
    const cert = store.certificates.find((c) => c.id === req.params.id);
    if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
    cert.verificationStatus = cert.verificationStatus === 'valid' ? 'revoked' : 'valid';
    if (cert.verificationStatus === 'revoked') {
      cert.revokedReason = parsed.success ? parsed.data.reason || 'Revoked by administrator' : 'Revoked by administrator';
      cert.revokedAt = new Date().toISOString();
    } else {
      cert.revokedReason = undefined;
      cert.revokedAt = undefined;
    }
    persistStore();
    logAdminAction(
      admin.email || admin.uid,
      'toggle_certificate_status',
      cert.certificateNumber,
      `Set to ${cert.verificationStatus}${cert.revokedReason ? ` (${cert.revokedReason})` : ''}`
    );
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
  // 7. DIRECT UPI QR PAYMENT VERIFICATION (9052257955-2@ibl)
  //    ₹9 per round per day — strictly for Round 1, Round 2, and Round 3 exams.
  //    Sign-up is OPTIONAL (guest student sessions supported).
  //    Validates 12-digit UTR or 23-char mixed alphanumeric Transaction ID,
  //    blocks duplicates/fake patterns, queues for SharifShaik Admin bank audit.
  // =========================================================================
  const PRICE_PER_ROUND_PER_DAY_INR = 9;
  const UPI_ID = '9052257955-2@ibl';
  const UPI_PAYEE_NAME = 'SHAIK MAHMAD SHARIF';
  const EXAM_ROUNDS = [
    { round: 1 as const, label: 'Round 1 · Beginner', mcqs: 20, pricePerDayInr: PRICE_PER_ROUND_PER_DAY_INR },
    { round: 2 as const, label: 'Round 2 · Intermediate', mcqs: 25, pricePerDayInr: PRICE_PER_ROUND_PER_DAY_INR },
    { round: 3 as const, label: 'Round 3 · Advanced', mcqs: 50, pricePerDayInr: PRICE_PER_ROUND_PER_DAY_INR },
  ];

  app.get('/api/payments/config', (_req: Request, res: Response) => {
    return res.json({
      paymentMethod: 'none',
      paymentsDisabled: true,
      allAccessFree: true,
      currency: 'INR',
      pricePerRoundPerDayInr: 0,
      rounds: EXAM_ROUNDS.map((r) => ({ ...r, pricePerDayInr: 0 })),
      merchantName: 'DEVLEARN by SharifShaik',
      examCountdownSeconds: 77,
    });
  });

  app.get('/api/payments/status', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser);
    if (!stu) {
      return res.json({ isPremium: true, allAccessFree: true, expiresAt: null, daysRemaining: 0, submissions: [] });
    }

    const store = getStore();
    const member = store.premiumMembers[stu.userId];
    const now = Date.now();
    const expMs = member ? new Date(member.expiresAt).getTime() : 0;
    const active = Boolean(member && expMs > now);
    const daysRemaining = active ? Math.ceil((expMs - now) / (24 * 60 * 60 * 1000)) : 0;

    const mySubmissions = store.upiSubmissions
      .filter((u) => u.userId === stu.userId)
      .slice(0, 20)
      .map((u) => ({
        id: u.id,
        referenceId: u.referenceId,
        referenceType: u.referenceType,
        rounds: u.rounds || [1],
        days: u.days,
        amountInr: u.amountInr,
        status: u.status,
        submittedAt: u.submittedAt,
        reviewedAt: u.reviewedAt || null,
      }));

    return res.json({
      isPremium: active,
      expiresAt: active ? member!.expiresAt : null,
      daysRemaining,
      totalDaysPurchased: member?.totalDaysPurchased || 0,
      submissions: mySubmissions,
    });
  });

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
    if (!stu) return res.json({ submissions: [], upiId: UPI_ID, payeeName: UPI_PAYEE_NAME });
    const list = getStore().upiSubmissions.filter((u) => u.userId === stu.userId).slice(0, 20);
    return res.json({ submissions: list, upiId: UPI_ID, payeeName: UPI_PAYEE_NAME });
  });

  app.post('/api/payments/upi/submit', (_req: Request, res: Response) => {
    return res.status(410).json({
      error: 'Payments are disabled. All DEVLEARN exams and features are 100% free!',
      allAccessFree: true,
    });
  });
  app.post('/api/payments/upi/submit-legacy-disabled', async (req: Request, res: Response) => {
    const authUser = await resolveAuth(req);
    const stu = getSafeStudentId(req, authUser) || {
      userId: `stu_guest_${crypto.randomBytes(6).toString('hex')}`,
      email: '',
      displayName: 'Guest Student',
    };

    const activeSusp = getActiveSuspension(stu.userId);
    if (activeSusp) {
      return res.status(423).json({
        error: 'Your account is currently suspended. Contact SharifShaik (9052257955) for review.',
        suspension: activeSusp,
      });
    }

    const parsed = z.object({
      referenceId: z.string().min(1).max(60),
      days: z.number().int().min(1).max(30).default(1),
      rounds: z.array(z.union([z.literal(1), z.literal(2), z.literal(3)])).min(1).max(3).default([1]),
      confirmedGenuine: z.literal(true),
      payerName: z.string().max(100).optional(),
      payerEmail: z.string().max(160).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please confirm you are genuine, select Round 1/2/3, and enter a valid payment reference ID.' });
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

    const uniqueRounds = Array.from(new Set(parsed.data.rounds)).sort((a, b) => a - b) as Array<1 | 2 | 3>;
    const days = parsed.data.days;
    // Server-side calculation: strictly ₹9 per round per day for Round 1, Round 2, and Round 3 exams only
    const amountInr = uniqueRounds.length * days * PRICE_PER_ROUND_PER_DAY_INR;
    const submission: StoredUpiSubmission = {
      id: `upi-${Date.now()}-${crypto.randomInt(100, 999)}`,
      userId: stu.userId,
      userEmail: stu.email || (parsed.data.payerEmail || '').trim().slice(0, 160),
      userName:
        stu.displayName !== 'Student' && stu.displayName !== 'Guest Student'
          ? stu.displayName
          : (parsed.data.payerName || '').trim().slice(0, 100) || stu.displayName,
      referenceId: check.clean,
      referenceType: check.type,
      upiId: UPI_ID,
      rounds: uniqueRounds,
      days,
      amountInr,
      status: 'pending_review',
      submittedAt: new Date().toISOString(),
    };
    store.upiSubmissions.unshift(submission);
    persistStore();

    // Sign a short-lived exam launch pass (15 min) so the student can proceed to the 01:17 countdown + fullscreen gate
    // Note: Permanent approval is granted ONLY after SharifShaik Admin bank verification!
    const launchPayload = Buffer.from(
      JSON.stringify({ uid: stu.userId, subId: submission.id, rounds: uniqueRounds, exp: Date.now() + 15 * 60 * 1000 })
    ).toString('base64url');
    const launchSig = crypto.createHmac('sha256', TOKEN_SECRET).update(launchPayload).digest('base64url');

    const roundText = uniqueRounds.map((r) => `Round ${r}`).join(', ');
    return res.json({
      verified: true,
      status: 'pending_review',
      referenceType: check.type,
      rounds: uniqueRounds,
      days,
      amountInr,
      submission,
      examLaunchPass: `${launchPayload}.${launchSig}`,
      message: `Successfully received for ${roundText} (₹${amountInr} · ${days} day${days > 1 ? 's' : ''}). Your ${check.type === 'utr_12' ? '12-digit UPI Reference ID' : '23-character Transaction ID'} passed backend format checks. Final bank settlement will be confirmed by SharifShaik — fraudulent submissions result in account suspension.`,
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
