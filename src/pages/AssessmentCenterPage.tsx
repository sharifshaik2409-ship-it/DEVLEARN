import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Lock,
  Maximize2,
  Play,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devlearnFetch } from '../lib/studentClient';
import { loadAutofillData, saveAutofillData } from '../lib/cookiePrefs';
import { CertificateModal, type CertificateRecord } from '../components/CertificateModal';
import { QrScannerPanel } from '../components/QrScannerPanel';
import { ExamLaunchGate } from '../components/ExamLaunchGate';

interface ExamCourseSummary {
  id: string;
  category: 'domain' | 'language';
  slug: string;
  name: string;
  domainName: string;
  badge: string;
  round1Questions: number;
  round2Questions: number;
  round3Questions: number;
  round1PassMarks: number;
  round2PassMarks: number;
  round3PassMarks: number;
  progress: {
    r1Passed: boolean;
    r2Passed: boolean;
    r3Passed: boolean;
    r1LockUntil: string | null;
    r2LockUntil: string | null;
    r3LockUntil: string | null;
    r1Best: number | null;
    r2Best: number | null;
    r3Best: number | null;
  } | null;
}

interface ActiveAttempt {
  id: string;
  courseId: string;
  courseName: string;
  domainName: string;
  examCategory: 'domain' | 'language';
  round: 1 | 2 | 3;
  totalQuestions: number;
  passMarks: number;
  answers: Record<string, 0 | 1 | 2 | 3>;
  markedForReview: string[];
  violationCount: number;
  status: string;
  startedAt: string;
}

interface PublicQuestion {
  id: string;
  courseId: string;
  round: 1 | 2 | 3;
  difficulty: string;
  topic: string;
  questionText: string;
  options: [string, string, string, string];
  marks: number;
}

interface SuspensionInfo {
  id: string;
  reason: string;
  suspendedAt: string;
  suspensionUntil: string;
  courseName: string;
  round: number;
}

interface ReviewItem {
  questionId: string;
  questionText: string;
  options: string[];
  selectedOption: number | null;
  correctOption: number;
  isCorrect: boolean;
  explanation: string;
}

function formatRemaining(targetIso: string | null, serverOffsetMs: number): string {
  if (!targetIso) return '';
  const ms = new Date(targetIso).getTime() - (Date.now() + serverOffsetMs);
  if (ms <= 0) return '0s';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

export function AssessmentCenterPage() {
  const { user, profile, getIdToken, showToast, navigate } = useApp();
  const [categoryTab, setCategoryTab] = useState<'domain' | 'language'>('domain');
  const [search, setSearch] = useState('');
  const [courses, setCourses] = useState<ExamCourseSummary[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [suspension, setSuspension] = useState<SuspensionInfo | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [, setTick] = useState(0);

  // Pre-exam briefing & fullscreen launch gate state (100% free — no payment gate)
  const [briefing, setBriefing] = useState<{ course: ExamCourseSummary; round: 1 | 2 | 3 } | null>(null);
  const [launchGate, setLaunchGate] = useState<{ course: ExamCourseSummary; round: 1 | 2 | 3 } | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const upiLaunchRef = null;
  const verifiedRounds: Array<1 | 2 | 3> = [1, 2, 3];

  // Active exam state (NO countdown timer!)
  const [attempt, setAttempt] = useState<ActiveAttempt | null>(null);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 0 | 1 | 2 | 3>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [violationCount, setViolationCount] = useState(0);
  const [violationMsg, setViolationMsg] = useState<string | null>(null);
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [savingAnswer, setSavingAnswer] = useState(false);
  const lastViolationClientRef = useRef(0);

  // Result + Review state
  const [lastResult, setLastResult] = useState<{
    result: {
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
    };
    review: ReviewItem[];
    courseName: string;
    allRoundsPassed: boolean;
  } | null>(null);

  // Certificate name confirmation modal
  const [certPrompt, setCertPrompt] = useState<{ courseId: string; courseName: string; type: 'round_1' | 'round_2' | 'round_3' | 'full' } | null>(null);
  const [certNameInput, setCertNameInput] = useState('');
  const [certPublicConsent, setCertPublicConsent] = useState(true);
  const [activeCertificate, setActiveCertificate] = useState<CertificateRecord | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getIdToken();
      const sName = profile?.displayName || user?.displayName || 'Student';
      const [cRes, certRes] = await Promise.all([
        devlearnFetch('/api/exams/courses', { idToken: token, studentName: sName }),
        devlearnFetch('/api/certificates/mine', { idToken: token, studentName: sName }),
      ]);
      if (cRes.ok) {
        const data = await cRes.json();
        setCourses(data.courses || []);
        setSuspension(data.suspension || null);
        if (data.serverTime) {
          setServerOffsetMs(new Date(data.serverTime).getTime() - Date.now());
        }
      }
      if (certRes.ok) {
        const cData = await certRes.json();
        setCertificates(cData.certificates || []);
      }
    } finally {
      setLoading(false);
    }
  }, [getIdToken, profile?.displayName, user?.displayName]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Keep suspension & 24h retake remaining wait periods ticking accurately from server time
  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, []);

  // Fullscreen & Violation Monitoring (deduplicated with 4s cooldown; honest browser limitations)
  const reportViolation = useCallback(
    async (type: 'tab_hidden' | 'window_blur' | 'fullscreen_exit', details: string) => {
      if (!attempt) return;
      const now = Date.now();
      if (now - lastViolationClientRef.current < 4000) return;
      lastViolationClientRef.current = now;

      const token = await getIdToken();
      const res = await devlearnFetch('/api/exams/violation', {
        method: 'POST',
        idToken: token,
        body: JSON.stringify({ attemptId: attempt.id, violationType: type, details }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.deduplicated || data.ignored) return;
      setViolationCount(data.violationCount || 0);
      if (data.suspended) {
        setSuspension(data.suspension);
        setAttempt(null);
        setQuestions([]);
        showToast('Examination suspended for 10 minutes due to 3 confirmed violations.', 'error');
      } else if (data.warning) {
        setViolationMsg(data.warning);
      }
    },
    [attempt, getIdToken, showToast]
  );

  useEffect(() => {
    if (!attempt) return;
    const onVis = () => {
      if (document.hidden) void reportViolation('tab_hidden', 'Browser tab switched or hidden');
    };
    const onBlur = () => {
      void reportViolation('window_blur', 'Browser window lost focus');
    };
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setFullscreenActive(active);
      if (!active) {
        void reportViolation('fullscreen_exit', 'Exited fullscreen mode');
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [attempt, reportViolation]);

  const startExam = async (course: ExamCourseSummary, round: 1 | 2 | 3) => {
    const token = await getIdToken();
    const sName = profile?.displayName || user?.displayName || 'Student';
    const res = await devlearnFetch('/api/exams/start', {
      method: 'POST',
      idToken: token,
      studentName: sName,
      body: JSON.stringify({ courseId: course.id, round, confirmedInstructions: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.suspension) setSuspension(data.suspension);
      showToast(data.error || 'Cannot start assessment.', 'error');
      return;
    }

    // Preserve fullscreen granted by ExamLaunchGate; otherwise request gracefully
    if (document.fullscreenElement) {
      setFullscreenActive(true);
    } else if (document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
        setFullscreenActive(Boolean(document.fullscreenElement));
      } catch {
        setFullscreenActive(false);
        showToast('Fullscreen was blocked by your browser. Exam continues with focus monitoring.', 'info');
      }
    }

    setBriefing(null);
    setConfirmed(false);
    setLastResult(null);
    setAttempt(data.attempt);
    setQuestions(data.questions || []);
    setAnswers(data.attempt.answers || {});
    setMarked(data.attempt.markedForReview || []);
    setViolationCount(data.attempt.violationCount || 0);
    setViolationMsg(null);
    setQIndex(0);
  };

  const handleSelectOption = async (qId: string, optIdx: 0 | 1 | 2 | 3) => {
    if (!attempt) return;
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
    setSavingAnswer(true);
    try {
      const token = await getIdToken();
      await devlearnFetch('/api/exams/answer', {
        method: 'POST',
        idToken: token,
        body: JSON.stringify({ attemptId: attempt.id, questionId: qId, selectedOption: optIdx }),
      });
    } finally {
      setSavingAnswer(false);
    }
  };

  const handleToggleReview = async (qId: string) => {
    if (!attempt) return;
    setMarked((prev) => (prev.includes(qId) ? prev.filter((x) => x !== qId) : [...prev, qId]));
    const token = await getIdToken();
    await devlearnFetch('/api/exams/answer', {
      method: 'POST',
      idToken: token,
      body: JSON.stringify({ attemptId: attempt.id, questionId: qId, toggleReview: true }),
    });
  };

  const handleSubmitExam = async () => {
    if (!attempt) return;
    setSubmitModalOpen(false);
    const token = await getIdToken();
    const res = await devlearnFetch('/api/exams/submit', {
      method: 'POST',
      idToken: token,
      body: JSON.stringify({ attemptId: attempt.id }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Submission failed.', 'error');
      return;
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => null);
    }
    setLastResult({
      result: data.result,
      review: data.review || [],
      courseName: attempt.courseName,
      allRoundsPassed: Boolean(data.allRoundsPassed),
    });
    setAttempt(null);
    setQuestions([]);
    await loadData();
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certPrompt) return;
    const trimmed = certNameInput.trim();
    if (trimmed.length < 2) {
      showToast('Please enter your full name for the certificate.', 'error');
      return;
    }
    saveAutofillData({ fullName: trimmed });
    const token = await getIdToken();
    const res = await devlearnFetch('/api/certificates/issue', {
      method: 'POST',
      idToken: token,
      body: JSON.stringify({
        courseId: certPrompt.courseId,
        certificateType: certPrompt.type,
        certificateName: trimmed,
        publicConsent: certPublicConsent,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not issue certificate.', 'error');
      return;
    }
    setCertPrompt(null);
    setActiveCertificate(data.certificate);
    await loadData();
    showToast('Certificate generated and verified!', 'success');
  };

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (c.category !== categoryTab) return false;
      if (!q) return true;
      return `${c.name} ${c.domainName} ${c.badge}`.toLowerCase().includes(q);
    });
  }, [courses, categoryTab, search]);

  // --- SUSPENSION LOCK SCREEN ---
  if (suspension && new Date(suspension.suspensionUntil).getTime() > Date.now() + serverOffsetMs) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-3xl border border-rose-500/50 bg-rose-950/30 text-center space-y-5">
        <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">Examination Temporarily Suspended</h1>
        <p className="text-sm text-rose-100/90 leading-relaxed">
          Your examination has been temporarily suspended due to repeated examination violations. You can resume after the suspension period expires.
        </p>
        <div className="p-4 rounded-2xl bg-black/30 border border-rose-400/30 text-xs space-y-1.5 text-left">
          <p><strong>Course:</strong> {suspension.courseName} (Round {suspension.round})</p>
          <p><strong>Reason:</strong> {suspension.reason}</p>
          <p><strong>Status:</strong> Active Suspension (Server-Enforced)</p>
          <p className="text-base font-mono font-bold text-amber-300 pt-2 text-center">
            Remaining Wait: {formatRemaining(suspension.suspensionUntil, serverOffsetMs)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 border border-white/20 text-white hover:bg-white/20 cursor-pointer"
        >
          Refresh Status
        </button>
      </div>
    );
  }

  // --- ACTIVE DISTRACTION-FREE EXAMINATION VIEW (NO COUNTDOWN TIMER!) ---
  if (attempt && questions.length > 0) {
    const q = questions[qIndex];
    const answeredCount = Object.keys(answers).length;
    const isMarked = marked.includes(q.id);

    return (
      <div className="fixed inset-0 z-50 bg-[#070414] text-white overflow-y-auto flex flex-col">
        {/* Top Exam Bar */}
        <header className="px-4 sm:px-6 py-3 border-b border-white/10 bg-[#0D0724] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-cyan-300">
              {attempt.courseName} · Round {attempt.round} ({attempt.round === 1 ? 'Beginner' : attempt.round === 2 ? 'Intermediate' : 'Advanced'})
            </p>
            <p className="text-[11px] text-slate-400">
              No Time Limit · Own Pace · Pass: {attempt.passMarks}/{attempt.totalQuestions} marks
            </p>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 font-mono tabular-nums">
              {answeredCount}/{attempt.totalQuestions} Answered
            </span>
            <span className={`px-2.5 py-1 rounded-lg border font-semibold ${violationCount > 0 ? 'bg-rose-500/20 border-rose-400/50 text-rose-200' : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'}`}>
              Violations: {violationCount}/3
            </span>
            {!fullscreenActive && (
              <button
                type="button"
                onClick={() => document.documentElement.requestFullscreen?.().then(() => setFullscreenActive(Boolean(document.fullscreenElement))).catch(() => null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Fullscreen
              </button>
            )}
            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 font-semibold cursor-pointer"
            >
              Submit Exam
            </button>
          </div>
        </header>

        {violationMsg && (
          <div className="px-4 py-2.5 bg-amber-500/20 border-b border-amber-400/40 text-amber-100 text-xs flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {violationMsg}
            </span>
            <button type="button" onClick={() => setViolationMsg(null)} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        <div className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Question Card */}
          <div className="lg:col-span-8 space-y-5">
            <div className="p-6 rounded-2xl bg-[#120A30] border border-white/10 space-y-5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span className="font-mono font-bold text-violet-300">
                  Question {qIndex + 1} of {questions.length}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-white/[0.06] border border-white/10">
                  {q.topic} · 1 Mark
                </span>
              </div>

              <h2 className="font-display text-lg sm:text-xl font-semibold leading-relaxed text-white">
                {q.questionText}
              </h2>

              <div className="space-y-3">
                {q.options.map((opt, idx) => {
                  const selected = answers[q.id] === idx;
                  const letter = ['A', 'B', 'C', 'D'][idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void handleSelectOption(q.id, idx as 0 | 1 | 2 | 3)}
                      className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                        selected
                          ? 'bg-violet-600/25 border-violet-400 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.7)]'
                          : 'bg-[#1C1245] border-white/10 text-slate-200 hover:border-cyan-400/60'
                      }`}
                    >
                      <span className={`w-7 h-7 rounded-lg font-mono text-xs font-bold inline-flex items-center justify-center shrink-0 ${selected ? 'bg-violet-500 text-white' : 'bg-white/10 text-slate-300'}`}>
                        {letter}
                      </span>
                      <span className="text-sm leading-relaxed">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => void handleToggleReview(q.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    isMarked ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-white/5 border-white/15 text-slate-300'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" /> {isMarked ? 'Marked for Review' : 'Mark for Review'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={qIndex === 0}
                    onClick={() => setQIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>
                  <button
                    type="button"
                    disabled={qIndex === questions.length - 1}
                    onClick={() => setQIndex((i) => Math.min(questions.length - 1, i + 1))}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-500 disabled:opacity-40 cursor-pointer"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            {savingAnswer && <p className="text-[11px] text-cyan-300">Saving answer to server...</p>}
          </div>

          {/* Question Palette */}
          <aside className="lg:col-span-4 p-5 rounded-2xl bg-[#120A30] border border-white/10 h-fit space-y-4">
            <h3 className="font-display text-sm font-bold">Question Palette</h3>
            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
              {questions.map((item, idx) => {
                const isAns = answers[item.id] !== undefined;
                const isRev = marked.includes(item.id);
                const isCurr = idx === qIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setQIndex(idx)}
                    className={`h-9 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                      isCurr
                        ? 'ring-2 ring-cyan-400 bg-cyan-600 text-white border-cyan-300'
                        : isRev
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : isAns
                        ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 pt-2 border-t border-white/10">
              <span>● Green = Answered</span>
              <span>● Amber = Review</span>
              <span>● Cyan = Current</span>
              <span>● Gray = Unanswered</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
              Note: Answers are checked server-side upon submission. Web browsers cannot fully prevent closing tabs, so best-effort monitoring is active.
            </p>
          </aside>
        </div>

        {/* Confirm Submit Modal */}
        {submitModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="max-w-md w-full p-6 rounded-2xl bg-[#160D38] border border-violet-400/40 space-y-4">
              <h3 className="font-display text-xl font-bold">Submit Round {attempt.round}?</h3>
              <p className="text-xs text-slate-300">
                You have answered <strong>{answeredCount}</strong> of <strong>{attempt.totalQuestions}</strong> questions. Unanswered questions score 0 marks.
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSubmitModalOpen(false)} className="px-4 py-2 rounded-xl text-xs bg-white/10 cursor-pointer">
                  Keep Reviewing
                </button>
                <button type="button" onClick={() => void handleSubmitExam()} className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 cursor-pointer">
                  Confirm Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-9 border border-violet-400/35 bg-gradient-to-br from-[#1C0D40] via-[#150A35] to-[#270D4A] text-white shadow-[0_24px_65px_-24px_rgba(168,85,247,0.62)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-fuchsia-500/24 blur-3xl"
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 text-[#281302] inline-flex items-center justify-center shrink-0 shadow-[0_0_38px_rgba(251,191,36,0.6)]">
            <Trophy className="w-9 h-9 sm:w-10 sm:h-10" />
          </div>
          <div className="space-y-2.5 flex-1">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              DEVLEARN <span className="hero-gradient-text">Assessment Center</span>
            </h1>
            <p className="text-sm text-[#CFC6EE] max-w-3xl leading-relaxed">
              Choose from <strong>42 Career &amp; Technical Domain exams</strong> or <strong>13 dedicated Programming Language exams</strong>. Complete 3 self-paced rounds with <strong>no time limit</strong>, earn round certificates as you pass, and unlock your official <strong>DEVLEARN Skill Assessment Certificate</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
              <span className="text-[#E5DCFF]">Round 1: 20 MCQs · Pass 12</span>
              <span aria-hidden="true" className="text-violet-400">|</span>
              <span className="text-[#E5DCFF]">Round 2: 25 MCQs · Pass 20</span>
              <span aria-hidden="true" className="text-violet-400">|</span>
              <span className="text-[#E5DCFF]">Round 3: 50 MCQs · Pass 30</span>
              <button
                type="button"
                onClick={() => navigate('/verify-certificate')}
                className="ml-auto px-4 py-1.5 rounded-full neon-pill-cta text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Verify a Certificate →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Optional Gmail Sign-In Notice */}
      {!user && (
        <section className="rounded-2xl border border-cyan-400/35 bg-cyan-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-cyan-200 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Sign up is optional — continue as guest or sync with Gmail
            </p>
            <p className="text-xs text-cyan-100/80">
              All Round 1, Round 2 &amp; Round 3 exams are 100% free with no payment required. Sign in with Gmail only if you want cross-device sync.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="shrink-0 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
          >
            Optional: Sign in with Gmail
          </button>
        </section>
      )}

      {/* UPI Payment Check Launch Banner */}
      {upiLaunchRef && (
        <section className="rounded-2xl border border-emerald-400/45 bg-emerald-500/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Payment reference received ({upiLaunchRef}) — unlocked for {verifiedRounds.map((r) => `Round ${r}`).join(', ')}
            </p>
            <p className="text-xs text-emerald-100/85">
              Click <strong>Start</strong> on your unlocked round below to launch the <strong>01:17</strong> circular countdown and grant <strong>Fullscreen Permission</strong>.
            </p>
          </div>
        </section>
      )}

      {/* Post-Submission Result & Review Card */}
      {lastResult && (
        <section className={`p-6 rounded-2xl border space-y-5 ${lastResult.result.passed ? 'bg-emerald-950/25 border-emerald-400/50' : 'bg-rose-950/25 border-rose-400/50'}`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-lg font-display font-bold">
                {lastResult.result.passed ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                ) : (
                  <XCircle className="w-6 h-6 text-rose-400" />
                )}
                <span>
                  {lastResult.result.passed
                    ? lastResult.allRoundsPassed
                      ? 'Congratulations! You have successfully completed all three examination rounds.'
                      : `Round ${lastResult.result.round} Passed!`
                    : `Round ${lastResult.result.round} Not Passed`}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {lastResult.courseName} · Score: <strong>{lastResult.result.correctCount}/{lastResult.result.totalQuestions}</strong> ({lastResult.result.percentage}%) · Required: {lastResult.result.passMarks} marks
              </p>
              {!lastResult.result.passed && lastResult.result.retakeEligibleAt && (
                <p className="text-xs text-amber-300 font-semibold">
                  24-hour retake restriction active · Eligible again in {formatRemaining(lastResult.result.retakeEligibleAt, serverOffsetMs)}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {lastResult.result.passed && (
                <button
                  type="button"
                  onClick={() => {
                    setCertNameInput(profile?.displayName || user?.displayName || loadAutofillData().fullName || '');
                    setCertPrompt({
                      courseId: lastResult.result.courseId,
                      courseName: lastResult.courseName,
                      type: `round_${lastResult.result.round}` as 'round_1' | 'round_2' | 'round_3',
                    });
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 cursor-pointer"
                >
                  Download Round {lastResult.result.round} Certificate
                </button>
              )}
              {lastResult.allRoundsPassed && (
                <button
                  type="button"
                  onClick={() => {
                    setCertNameInput(profile?.displayName || user?.displayName || loadAutofillData().fullName || '');
                    setCertPrompt({ courseId: lastResult.result.courseId, courseName: lastResult.courseName, type: 'full' });
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer"
                >
                  Claim Final 3-Round Certificate
                </button>
              )}
            </div>
          </div>

          <details className="rounded-xl bg-black/25 border border-white/10 p-4">
            <summary className="text-xs font-semibold cursor-pointer">View Answer Key &amp; Explanations ({lastResult.review.length} Questions)</summary>
            <div className="mt-4 space-y-3 max-h-96 overflow-y-auto pr-2">
              {lastResult.review.map((rev, idx) => (
                <div key={rev.questionId} className="p-3 rounded-lg bg-white/[0.04] border border-white/10 text-xs space-y-1">
                  <p className="font-semibold text-white">
                    {idx + 1}. {rev.questionText}
                  </p>
                  <p className={rev.isCorrect ? 'text-emerald-300' : 'text-rose-300'}>
                    Your answer: {rev.selectedOption !== null ? rev.options[rev.selectedOption] : 'Not answered'} · Correct: {rev.options[rev.correctOption]}
                  </p>
                  {rev.explanation && <p className="text-slate-400">{rev.explanation}</p>}
                </div>
              ))}
            </div>
          </details>
        </section>
      )}

      {/* Earned Certificates Strip */}
      {certificates.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" /> Your Issued Certificates ({certificates.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {certificates.map((cert) => (
              <div key={cert.certificateNumber} className="p-4 rounded-xl bg-white dark:bg-[#110A2B] border border-amber-300 dark:border-amber-400/35 space-y-2.5">
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold truncate text-slate-900 dark:text-white">{cert.courseName}</p>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${cert.verificationStatus === 'valid' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-orange-500/15 text-orange-700 dark:text-orange-300'}`}>
                      {cert.verificationStatus === 'valid' ? 'VALID' : 'REVOKED'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {cert.certificateType === 'full' ? 'Master Certificate' : cert.certificateType.replace('_', ' ').toUpperCase()} · {cert.certificateNumber}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveCertificate(cert)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 dark:bg-amber-500/20 border border-indigo-600 dark:border-amber-400/50 text-white dark:text-amber-200 cursor-pointer"
                  >
                    View / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/verify-certificate/${encodeURIComponent(cert.certificateNumber)}`)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:brightness-95 cursor-pointer"
                  >
                    Verify QR
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/#/verify-certificate/${encodeURIComponent(cert.certificateNumber)}`;
                      navigator.clipboard?.writeText(url).catch(() => null);
                      showToast('Verification link copied!', 'success');
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:brightness-95 cursor-pointer"
                  >
                    Share
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Category Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-light-surface-container dark:bg-[#110A2B] border border-light-outline-variant dark:border-white/10">
          <button
            type="button"
            onClick={() => setCategoryTab('domain')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${categoryTab === 'domain' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Career &amp; Technical Domains (42+)
          </button>
          <button
            type="button"
            onClick={() => setCategoryTab('language')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${categoryTab === 'language' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Programming Languages (13)
          </button>
        </div>

        <div className="relative sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search course or language..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-light-outline-variant dark:border-white/10 text-xs focus:outline-none focus:border-violet-400"
          />
        </div>
      </div>

      {/* Course Cards */}
      {loading ? (
        <p className="text-sm text-slate-400 py-8 text-center">Loading examinations...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCourses.map((course) => {
            const p = course.progress;
            const r1Done = Boolean(p?.r1Passed);
            const r2Done = Boolean(p?.r2Passed);
            const r3Done = Boolean(p?.r3Passed);
            const allDone = r1Done && r2Done && r3Done;

            return (
              <article key={course.id} className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/95 border border-light-outline-variant dark:border-white/10 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-400">
                      {course.domainName}
                    </span>
                    <h3 className="font-display text-base font-bold">{course.name}</h3>
                  </div>
                  <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-600/30 to-cyan-500/30 border border-white/15 font-mono text-xs font-bold inline-flex items-center justify-center shrink-0">
                    {course.badge}
                  </span>
                </div>

                <div className="space-y-2">
                  {([1, 2, 3] as const).map((r) => {
                    const done = r === 1 ? r1Done : r === 2 ? r2Done : r3Done;
                    const unlocked = r === 1 || (r === 2 && r1Done) || (r === 3 && r2Done);
                    const lockUntil = r === 1 ? p?.r1LockUntil : r === 2 ? p?.r2LockUntil : p?.r3LockUntil;
                    const locked24h = lockUntil && new Date(lockUntil).getTime() > Date.now() + serverOffsetMs;
                    const mcqs = r === 1 ? course.round1Questions : r === 2 ? course.round2Questions : course.round3Questions;
                    const pass = r === 1 ? course.round1PassMarks : r === 2 ? course.round2PassMarks : course.round3PassMarks;
                    const best = r === 1 ? p?.r1Best : r === 2 ? p?.r2Best : p?.r3Best;

                    return (
                      <div key={r} className="p-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold">
                            Round {r} · {r === 1 ? 'Beginner' : r === 2 ? 'Intermediate' : 'Advanced'}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {mcqs} MCQs · Pass {pass} {best !== null && best !== undefined ? `· Best: ${best}/${mcqs}` : ''}
                          </p>
                          {locked24h && (
                            <p className="text-[10px] text-amber-300 font-mono">
                              Retake in {formatRemaining(lockUntil, serverOffsetMs)}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {done && (
                            <button
                              type="button"
                              onClick={() => {
                                setCertNameInput(profile?.displayName || user?.displayName || loadAutofillData().fullName || '');
                                setCertPrompt({ courseId: course.id, courseName: course.name, type: `round_${r}` as 'round_1' | 'round_2' | 'round_3' });
                              }}
                              className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-bold cursor-pointer"
                            >
                              Cert
                            </button>
                          )}
                          {done ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Passed
                            </span>
                          ) : !unlocked ? (
                            <span className="inline-flex items-center gap-1 text-slate-500 text-[10px]">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          ) : locked24h ? (
                            <span className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-[10px] font-semibold">
                              24h Wait
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmed(false);
                                setBriefing({ course, round: r });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-white" /> Start
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {allDone && (
                  <button
                    type="button"
                    onClick={() => {
                      setCertNameInput(profile?.displayName || user?.displayName || loadAutofillData().fullName || '');
                      setCertPrompt({ courseId: course.id, courseName: course.name, type: 'full' });
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 cursor-pointer"
                  >
                    <Award className="w-4 h-4" /> Download Final Certificate
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pre-Exam Briefing Modal */}
      {briefing && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="max-w-lg w-full p-6 rounded-2xl bg-[#120A30] border border-violet-400/50 text-white space-y-4">
            <h3 className="font-display text-xl font-bold">{briefing.course.name} — Round {briefing.round}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-white/[0.05]">Category: <strong>{briefing.course.category === 'language' ? 'Programming Language' : 'Career Domain'}</strong></div>
              <div className="p-3 rounded-xl bg-white/[0.05]">Duration: <strong>No Time Limit</strong></div>
              <div className="p-3 rounded-xl bg-white/[0.05]">Questions: <strong>{briefing.round === 1 ? briefing.course.round1Questions : briefing.round === 2 ? briefing.course.round2Questions : briefing.course.round3Questions} MCQs</strong></div>
              <div className="p-3 rounded-xl bg-white/[0.05]">Pass Marks: <strong>{briefing.round === 1 ? briefing.course.round1PassMarks : briefing.round === 2 ? briefing.course.round2PassMarks : briefing.course.round3PassMarks}</strong></div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-100 leading-relaxed">
              &ldquo;You are entering examination mode. Leaving the examination window or exiting fullscreen may result in a violation. Three confirmed violations trigger a 10-minute suspension. Failing a round enforces a server-side 24-hour retake wait.&rdquo;
            </div>
            <label className="flex items-start gap-2.5 text-xs cursor-pointer">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 accent-violet-500" />
              <span>I have read and confirm the examination instructions.</span>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBriefing(null)} className="px-4 py-2 rounded-xl text-xs bg-white/10 cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                disabled={!confirmed}
                onClick={() => {
                  const target = { course: briefing.course, round: briefing.round };
                  setBriefing(null);
                  setConfirmed(false);
                  setLaunchGate(target);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white explore-cta disabled:opacity-40 cursor-pointer"
              >
                Start Free Exam
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 01:17 Circular Countdown + Fullscreen Permission Launch Gate */}
      {launchGate && (
        <ExamLaunchGate
          title={`${launchGate.course.name} — Round ${launchGate.round}`}
          subtitle={`${launchGate.round === 1 ? 'Beginner' : launchGate.round === 2 ? 'Intermediate' : 'Advanced'} · ${launchGate.round === 1 ? launchGate.course.round1Questions : launchGate.round === 2 ? launchGate.course.round2Questions : launchGate.course.round3Questions} MCQs · Untimed once entered`}
          onEnterExam={async () => {
            const g = launchGate;
            setLaunchGate(null);
            if (g) {
              await startExam(g.course, g.round);
            }
          }}
          onCancel={() => setLaunchGate(null)}
        />
      )}

      {/* Certificate Name Confirmation Modal */}
      {certPrompt && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleIssueCertificate} className="max-w-md w-full p-6 rounded-2xl bg-[#120A30] border border-amber-400/50 text-white space-y-4">
            <h3 className="font-display text-lg font-bold">Confirm Your Certificate Name</h3>
            <p className="text-xs text-slate-300">
              What name would you like to display on your certificate for <strong>{certPrompt.courseName}</strong>?
            </p>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={certNameInput}
              onChange={(e) => setCertNameInput(e.target.value)}
              placeholder="Enter your full name exactly as it should appear"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={certPublicConsent}
                onChange={(e) => setCertPublicConsent(e.target.checked)}
                className="mt-0.5 accent-indigo-500"
              />
              <span>
                Allow my full name and exam scores to appear on the public QR verification page. (If unchecked, your name is masked while still proving authenticity.)
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCertPrompt(null)} className="px-4 py-2 rounded-xl text-xs bg-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 cursor-pointer">
                Generate Certificate
              </button>
            </div>
          </form>
        </div>
      )}

      {activeCertificate && (
        <CertificateModal
          certificate={activeCertificate}
          onClose={() => setActiveCertificate(null)}
          onToast={showToast}
        />
      )}
    </div>
  );
}

/* ============================================================
   PUBLIC CERTIFICATE VERIFICATION (/verify-certificate/:id?)
   Supports Method 1 (Live Camera QR Scanner) & Method 2 (Manual ID)
   ============================================================ */
export function VerifyCertificatePage({ certId }: { certId?: string }) {
  const { navigate, showToast } = useApp();
  const [input, setInput] = useState(certId || '');
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [result, setResult] = useState<{
    checked: boolean;
    valid: boolean;
    status?: 'valid' | 'revoked' | 'not_found';
    error?: string;
    certificate?: {
      certificateNumber: string;
      certificateType: string;
      certificateName: string;
      privacyMasked?: boolean;
      courseName: string;
      examTitle?: string;
      domainName: string;
      completionDate: string;
      completionTimeIst?: string;
      achievementLevel?: string;
      obtainedMarks?: number;
      maximumMarks?: number;
      percentage?: number;
      round1Score?: string;
      round2Score?: string;
      round3Score?: string;
      singleRoundScore?: string;
      verificationStatus: string;
      authorizedSignature: string;
      issuingPlatform: string;
    };
  }>({ checked: false, valid: false });

  const lookup = useCallback(async (id: string) => {
    const clean = id.trim().toUpperCase();
    if (!clean) return;
    setLoadingVerify(true);
    try {
      const res = await fetch(`/api/certificates/verify/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (res.ok && data.certificate) {
        setResult({
          checked: true,
          valid: Boolean(data.valid),
          status: data.status || (data.valid ? 'valid' : 'revoked'),
          certificate: data.certificate,
        });
      } else {
        setResult({
          checked: true,
          valid: false,
          status: 'not_found',
          error: data.error || 'Certificate not found.',
        });
      }
    } catch {
      setResult({
        checked: true,
        valid: false,
        status: 'not_found',
        error: 'Unable to reach verification server. Please retry.',
      });
    } finally {
      setLoadingVerify(false);
    }
  }, []);

  useEffect(() => {
    if (certId) {
      setInput(certId);
      void lookup(certId);
    }
  }, [certId, lookup]);

  const statusCardClass =
    result.status === 'valid'
      ? 'bg-emerald-50 dark:bg-emerald-950/25 border-emerald-400 text-emerald-950 dark:text-emerald-50'
      : result.status === 'revoked'
      ? 'bg-orange-50 dark:bg-orange-950/25 border-orange-400 text-orange-950 dark:text-orange-50'
      : 'bg-slate-100 dark:bg-slate-900/60 border-slate-300 dark:border-rose-400/50 text-slate-900 dark:text-rose-100';

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-6">
      <div className="text-center space-y-2">
        <ShieldCheck className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Verify a NEXORA Certificate
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Recruiters and learners can verify any NEXORA or historical DEVLEARN certificate by scanning its QR code or entering its ID below. No private emails, phones, or passwords are ever exposed.
        </p>
      </div>

      {/* Method 1: Live Camera QR Scanner */}
      <QrScannerPanel
        onDetected={(detectedId) => {
          setInput(detectedId);
          showToast(`QR detected: ${detectedId}`, 'success');
          navigate(`/verify-certificate/${encodeURIComponent(detectedId)}`);
          void lookup(detectedId);
        }}
      />

      {/* Method 2: Manual Certificate ID Entry */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#110A2B] p-4 space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Or Enter Certificate ID Manually
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = input.trim();
            if (!clean) return;
            navigate(`/verify-certificate/${encodeURIComponent(clean)}`);
            void lookup(clean);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g., NXR-PSA-2026-12345 or DEVL-PSA-2026-12345"
            className="flex-1 px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0B0F24] border border-slate-300 dark:border-white/15 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={loadingVerify}
            className="px-6 py-3 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer disabled:opacity-60"
          >
            {loadingVerify ? 'Verifying...' : 'Verify ID'}
          </button>
        </form>
      </div>

      {/* Verification Status Result Card */}
      {result.checked && (
        <div className={`p-6 rounded-2xl border-2 space-y-4 transition-colors ${statusCardClass}`}>
          {result.certificate ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 font-display text-xl font-bold">
                  {result.status === 'valid' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  )}
                  <span>
                    {result.status === 'valid'
                      ? 'VALID — Authentic Certificate'
                      : 'REVOKED — No Longer Active'}
                  </span>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                    result.status === 'valid'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-orange-600 text-white'
                  }`}
                >
                  {result.status === 'valid' ? 'VERIFIED' : 'REVOKED'}
                </span>
              </div>

              {result.certificate.privacyMasked && (
                <p className="text-xs rounded-lg bg-slate-900/10 dark:bg-white/10 px-3 py-2 font-medium">
                  The holder chose to keep their full name and detailed scores private. Authenticity, course, date, and certificate status remain officially verified.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                <p><strong>Certificate ID:</strong> <span className="font-mono">{result.certificate.certificateNumber}</span></p>
                <p><strong>Recipient Name:</strong> {result.certificate.certificateName}</p>
                <p><strong>Course:</strong> {result.certificate.courseName}</p>
                <p><strong>Domain:</strong> {result.certificate.domainName}</p>
                <p><strong>Issued On (IST):</strong> {result.certificate.completionDate}{result.certificate.completionTimeIst ? ` · ${result.certificate.completionTimeIst}` : ''}</p>
                <p><strong>Issuing Platform:</strong> {result.certificate.issuingPlatform}</p>
                {result.certificate.achievementLevel && (
                  <p><strong>Achievement Level:</strong> <span className="font-bold">{result.certificate.achievementLevel}</span></p>
                )}
                {typeof result.certificate.percentage === 'number' && !result.certificate.privacyMasked && (
                  <p>
                    <strong>Verified Score:</strong>{' '}
                    {result.certificate.obtainedMarks !== undefined && result.certificate.maximumMarks !== undefined
                      ? `${result.certificate.obtainedMarks} / ${result.certificate.maximumMarks} (${result.certificate.percentage}%)`
                      : `${result.certificate.percentage}%`}
                  </p>
                )}
                <p><strong>Certificate Type:</strong> {result.certificate.certificateType === 'full' ? 'Full 3-Round Master' : result.certificate.certificateType.replace('_', ' ').toUpperCase()}</p>
                <p><strong>Authorized Signatory:</strong> {result.certificate.authorizedSignature}</p>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <XCircle className="w-6 h-6 text-rose-500 shrink-0" />
              <div>
                <p className="font-display font-bold text-base">INVALID / NOT FOUND</p>
                <p className="text-xs opacity-80">{result.error || 'No valid certificate matches that Certificate ID.'}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
