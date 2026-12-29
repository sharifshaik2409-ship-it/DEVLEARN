import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  ALL_EXAM_COURSES,
  buildBaseQuestionsForCourse,
  type ExamCourseDef,
  type PublicQuestion,
  type ServerQuestion,
} from './questionCatalog';

export interface StoredAttempt {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  courseId: string;
  examCategory: 'domain' | 'language';
  round: 1 | 2 | 3;
  questionIds: string[];
  answers: Record<string, 0 | 1 | 2 | 3>;
  markedForReview: string[];
  status: 'in_progress' | 'submitted' | 'suspended';
  startedAt: string;
  submittedAt?: string;
  score?: number;
  totalQuestions: number;
  passMarks: number;
  passed?: boolean;
  violationCount: number;
  lastViolationAt?: number;
}

export interface StoredRoundResult {
  attemptId: string;
  userId: string;
  courseId: string;
  round: 1 | 2 | 3;
  score: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  percentage: number;
  passMarks: number;
  passed: boolean;
  retakeEligibleAt: string | null;
  completedAt: string;
}

export interface StoredViolation {
  id: string;
  attemptId: string;
  userId: string;
  violationType: string;
  details: string;
  occurredAt: string;
}

export interface StoredSuspension {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  attemptId: string;
  courseId: string;
  courseName: string;
  round: 1 | 2 | 3;
  reason: string;
  suspendedAt: string;
  suspensionUntil: string;
  isActive: boolean;
  liftedBy?: string;
  liftedAt?: string;
  adminReason?: string;
}

export interface StoredCertificate {
  id: string;
  certificateNumber: string;
  certificateType: 'round_1' | 'round_2' | 'round_3' | 'full';
  userId: string;
  courseId: string;
  courseName: string;
  domainName: string;
  certificateName: string;
  completionDate: string;
  round1Score?: string;
  round2Score?: string;
  round3Score?: string;
  singleRoundScore?: string;
  singleRoundQuestions?: number;
  verificationStatus: 'valid' | 'revoked';
  authorizedSignature: string;
  createdAt: string;
  /** Optional fields populated on newly issued certificates (historical records untouched). */
  publicConsent?: boolean;
  achievementLevel?: string;
  obtainedMarks?: number;
  maximumMarks?: number;
  percentage?: number;
  incorrectAnswers?: number;
  unansweredQuestions?: number;
  examTitle?: string;
  completionTimeIst?: string;
  issueDateIst?: string;
  issuingPlatform?: string;
  attemptId?: string;
  revokedReason?: string;
  revokedAt?: string;
}

export interface CertThresholdConfig {
  excellentMin: number;
  veryGoodMin: number;
  goodMin: number;
  passingPct: number;
  authorizedSignature: string;
  organizationName: string;
}

export const DEFAULT_CERT_CONFIG: CertThresholdConfig = {
  excellentMin: 90,
  veryGoodMin: 80,
  goodMin: 70,
  passingPct: 60,
  authorizedSignature: 'Sharif Shaik',
  organizationName: 'NEXORA',
};

export interface StoredAdminAction {
  id: string;
  adminId: string;
  actionType: string;
  targetId: string;
  reason: string;
  occurredAt: string;
}

export interface StoredLearningSession {
  userId: string;
  userEmail: string;
  displayName: string;
  minutesSpent: number;
  lastRoute: string;
  skillsCompleted: number;
  updatedAt: string;
}

export interface StoredPassport {
  handle: string;
  userId: string;
  fullName: string;
  headline: string;
  careerGoals: string;
  githubUrl: string;
  linkedinUrl: string;
  resumeSummary: string;
  demonstratedSkills: string[];
  projects: Array<{
    id: string;
    title: string;
    description: string;
    techStack: string[];
    githubUrl: string;
    liveUrl: string;
    verificationStatus: 'self_submitted' | 'ai_assisted' | 'verified';
  }>;
  achievements: string[];
  certificateNumbers: string[];
  privacy: {
    isPublic: boolean;
    showGoals: boolean;
    showSkills: boolean;
    showProjects: boolean;
    showCertificates: boolean;
    showResume: boolean;
  };
  updatedAt: string;
}

export interface StoredProofSubmission {
  id: string;
  userId: string;
  skillId: string;
  skillName: string;
  careerId: string;
  githubUrl: string;
  liveUrl: string;
  notes: string;
  fileName: string;
  score: number;
  evaluatorType: 'ai_assisted' | 'automated_rubric';
  feedback: string;
  rubricBreakdown: Array<{ criterion: string; met: boolean; note: string }>;
  submittedAt: string;
}

export interface StoredPremiumMembership {
  userId: string;
  userEmail: string;
  userName: string;
  isPremium: boolean;
  expiresAt: string;
  totalDaysPurchased: number;
  lastPaymentId: string;
  updatedAt: string;
}

export interface StoredUpiSubmission {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  referenceId: string;
  referenceType: 'utr_12' | 'txn_23';
  upiId: string;
  rounds?: Array<1 | 2 | 3>;
  days: number;
  amountInr: number;
  status: 'pending_review' | 'approved' | 'rejected_suspended';
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  adminNote?: string;
}

interface AdminCredentialStore {
  email: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

interface StoreShape {
  customCourses: ExamCourseDef[];
  courseOverrides: Record<string, Partial<Pick<ExamCourseDef, 'round1PassMarks' | 'round2PassMarks' | 'round3PassMarks' | 'isActive'>>>;
  customQuestions: ServerQuestion[];
  attempts: StoredAttempt[];
  results: StoredRoundResult[];
  violations: StoredViolation[];
  suspensions: StoredSuspension[];
  certificates: StoredCertificate[];
  adminActions: StoredAdminAction[];
  learningSessions: Record<string, StoredLearningSession>;
  passports: Record<string, StoredPassport>;
  submissions: StoredProofSubmission[];
  upiSubmissions: StoredUpiSubmission[];
  premiumMembers: Record<string, StoredPremiumMembership>;
  adminCredential: AdminCredentialStore | null;
  certConfig?: CertThresholdConfig;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'devlearn-store.json');

const DEFAULT_STORE: StoreShape = {
  customCourses: [],
  courseOverrides: {},
  customQuestions: [],
  attempts: [],
  results: [],
  violations: [],
  suspensions: [],
  certificates: [],
  adminActions: [],
  learningSessions: {},
  passports: {},
  submissions: [],
  upiSubmissions: [],
  premiumMembers: {},
  adminCredential: null,
  certConfig: { ...DEFAULT_CERT_CONFIG },
};

let store: StoreShape = loadStore();
const baseQuestionsCache = new Map<string, ServerQuestion[]>();

function loadStore(): StoreShape {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<StoreShape>;
      return { ...DEFAULT_STORE, ...parsed };
    }
  } catch {
    // Fall back to fresh store if corrupted
  }
  return { ...DEFAULT_STORE };
}

function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Keep operating in-memory if filesystem is read-only
  }
}

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash };
}

export function verifyPasswordHash(password: string, salt: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getStore() {
  return store;
}

export function persistStore() {
  saveStore();
}

export function getAllCourses(): ExamCourseDef[] {
  const merged = [...ALL_EXAM_COURSES, ...store.customCourses];
  return merged.map((c) => {
    const ov = store.courseOverrides[c.id];
    return ov ? { ...c, ...ov } : c;
  });
}

export function getCourseById(courseId: string): ExamCourseDef | undefined {
  return getAllCourses().find((c) => c.id === courseId);
}

export function getApprovedQuestionsForCourse(courseId: string, round: 1 | 2 | 3): ServerQuestion[] {
  const course = getCourseById(courseId);
  if (!course) return [];

  if (!baseQuestionsCache.has(courseId)) {
    baseQuestionsCache.set(courseId, buildBaseQuestionsForCourse(course));
  }
  const base = (baseQuestionsCache.get(courseId) || []).filter((q) => q.round === round && q.isActive);
  const custom = store.customQuestions.filter(
    (q) => q.courseId === courseId && q.round === round && q.approvalStatus === 'approved' && q.isActive
  );

  // Merge custom approved questions ahead of generated bank, keeping unique IDs
  const byId = new Map<string, ServerQuestion>();
  for (const q of custom) byId.set(q.id, q);
  for (const q of base) {
    if (!byId.has(q.id)) byId.set(q.id, q);
  }
  return Array.from(byId.values());
}

export function sanitizeQuestion(q: ServerQuestion): PublicQuestion {
  return {
    id: q.id,
    courseId: q.courseId,
    round: q.round,
    difficulty: q.difficulty,
    topic: q.topic,
    questionText: q.questionText,
    options: q.options,
    marks: q.marks,
  };
}

export function findQuestionById(courseId: string, round: 1 | 2 | 3, qId: string): ServerQuestion | undefined {
  return getApprovedQuestionsForCourse(courseId, round).find((q) => q.id === qId);
}

export function getRoundMeta(course: ExamCourseDef, round: 1 | 2 | 3) {
  if (round === 1) return { total: course.round1Questions, passMarks: course.round1PassMarks };
  if (round === 2) return { total: course.round2Questions, passMarks: course.round2PassMarks };
  return { total: course.round3Questions, passMarks: course.round3PassMarks };
}

export function getActiveSuspension(userId: string): StoredSuspension | null {
  const now = Date.now();
  let changed = false;
  for (const s of store.suspensions) {
    if (s.userId === userId && s.isActive && new Date(s.suspensionUntil).getTime() <= now) {
      s.isActive = false;
      changed = true;
    }
  }
  if (changed) saveStore();
  return store.suspensions.find((s) => s.userId === userId && s.isActive) || null;
}

export function getRetakeLock(userId: string, courseId: string, round: 1 | 2 | 3): string | null {
  const now = Date.now();
  // Check if user already passed this round
  const passed = store.results.some((r) => r.userId === userId && r.courseId === courseId && r.round === round && r.passed);
  if (passed) return null;

  const latestFail = [...store.results]
    .filter((r) => r.userId === userId && r.courseId === courseId && r.round === round && !r.passed && r.retakeEligibleAt)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())[0];

  if (!latestFail?.retakeEligibleAt) return null;
  if (new Date(latestFail.retakeEligibleAt).getTime() > now) {
    return latestFail.retakeEligibleAt;
  }
  return null;
}

export function hasPassedRound(userId: string, courseId: string, round: 1 | 2 | 3): boolean {
  return store.results.some((r) => r.userId === userId && r.courseId === courseId && r.round === round && r.passed);
}

export function getBestPassedResult(userId: string, courseId: string, round: 1 | 2 | 3): StoredRoundResult | undefined {
  return [...store.results]
    .filter((r) => r.userId === userId && r.courseId === courseId && r.round === round && r.passed)
    .sort((a, b) => b.score - a.score)[0];
}

export function generateCertificateNumber(type: StoredCertificate['certificateType']): string {
  const year = new Date().getFullYear();
  const tag = type === 'full' ? 'PSA' : type === 'round_1' ? 'R1' : type === 'round_2' ? 'R2' : 'R3';
  const rand = crypto.randomInt(10000, 99999);
  return `NXR-${tag}-${year}-${rand}`;
}

export function getCertConfig(): CertThresholdConfig {
  return { ...DEFAULT_CERT_CONFIG, ...(store.certConfig || {}) };
}

export function updateCertConfig(patch: Partial<CertThresholdConfig>): CertThresholdConfig {
  store.certConfig = { ...getCertConfig(), ...patch };
  saveStore();
  return store.certConfig;
}

export function computeAchievementLevel(percentage: number, config: CertThresholdConfig = getCertConfig()): string {
  if (percentage >= config.excellentMin) return 'EXCELLENT';
  if (percentage >= config.veryGoodMin) return 'VERY GOOD';
  if (percentage >= config.goodMin) return 'GOOD';
  return 'SUCCESSFULLY COMPLETED';
}

export function formatIstDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatIstTime(date: Date = new Date()): string {
  return `${new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date)} IST`;
}

export function maskPublicName(fullName: string): string {
  return String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => (part.length <= 1 ? '*' : `${part[0]}${'*'.repeat(Math.max(2, Math.min(5, part.length - 1)))}`))
    .join(' ');
}

export function logAdminAction(adminId: string, actionType: string, targetId: string, reason: string) {
  store.adminActions.unshift({
    id: `act-${Date.now()}-${crypto.randomInt(100, 999)}`,
    adminId,
    actionType,
    targetId,
    reason,
    occurredAt: new Date().toISOString(),
  });
  if (store.adminActions.length > 500) store.adminActions.length = 500;
  saveStore();
}
