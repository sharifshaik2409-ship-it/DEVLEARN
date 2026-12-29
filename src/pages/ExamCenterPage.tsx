import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Eye,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devlearnFetch } from '../lib/studentClient';
import type { UnifiedMcqItem } from '../lib/mcqQuality';
import { VisualAnswerReview } from '../components/exam/VisualAnswerReview';

type ExamKind = 'aptitude_50' | 'verbal_30' | 'interview_r1' | 'interview_r2' | 'interview_r3';

interface ExamQuestionPublic {
  id: string;
  question: string;
  topic: string;
  subtopic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  options: [string, string, string, string];
}

interface ActiveExam {
  id: string;
  examKind: ExamKind;
  title: string;
  domain: string;
  totalQuestions: number;
  questions: ExamQuestionPublic[];
}

interface ExamResultSummary {
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  percentage: number;
  performanceLevel: string;
  timeTakenSeconds: number;
  topicBreakdown: Array<{ topic: string; correct: number; total: number; pct: number }>;
}

interface MetaPayload {
  counts: {
    aptitudeBank: number;
    aptitudeTopics: number;
    verbalBank: number;
    verbalTopics: number;
    interviewRoundCounts: { round1: number; round2: number; round3: number };
  };
  domains: string[];
  qualityReports: {
    aptitude: { total: number; duplicateQuestions: number; flaggedLengthBias: number; longestIsCorrectPct: number; answerDistribution: Record<string, number> };
    verbal: { total: number; duplicateQuestions: number; flaggedLengthBias: number; longestIsCorrectPct: number; answerDistribution: Record<string, number> };
  };
  seenQuestionCount: number;
  history: Array<{
    id: string;
    examKind: ExamKind;
    title: string;
    domain: string;
    submittedAt: string;
    result: ExamResultSummary;
  }>;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

function fmtTimer(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function ExamCenterPage() {
  const { user, profile, getIdToken, showToast } = useApp();
  const studentName = profile?.displayName || user?.displayName || 'Student';

  const [meta, setMeta] = useState<MetaPayload | null>(null);
  const [domain, setDomain] = useState('Software Engineering');
  const [course, setCourse] = useState('Full Stack & Core CS');
  const [role, setRole] = useState('Software Engineer');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');

  const [activeExam, setActiveExam] = useState<ActiveExam | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsed, setElapsed] = useState(0);
  const [starting, setStarting] = useState<ExamKind | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [submittedResult, setSubmittedResult] = useState<{
    title: string;
    result: ExamResultSummary;
    reviewQuestions: UnifiedMcqItem[];
    selectedAnswers: Record<string, number>;
  } | null>(null);
  const [visualizeMode, setVisualizeMode] = useState(false);

  const loadMeta = useCallback(async () => {
    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/exam-center/meta', { idToken: token, studentName });
      if (res.ok) setMeta((await res.json()) as MetaPayload);
    } catch {
      // ignore initial offline load
    }
  }, [getIdToken, studentName]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    if (!activeExam || submittedResult) return;
    const t = window.setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => window.clearInterval(t);
  }, [activeExam, submittedResult]);

  const startExam = async (examKind: ExamKind) => {
    setStarting(examKind);
    setSubmittedResult(null);
    setVisualizeMode(false);
    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/exam-center/start', {
        method: 'POST',
        idToken: token,
        studentName,
        body: JSON.stringify({ examKind, domain, course, role, difficulty }),
      });
      if (!res.ok) {
        showToast('Could not start exam. Please retry.', 'error');
        return;
      }
      const data = (await res.json()) as { exam: ActiveExam };
      setActiveExam(data.exam);
      setQIndex(0);
      setAnswers({});
      setElapsed(0);
    } catch {
      showToast('Network error starting exam.', 'error');
    } finally {
      setStarting(null);
    }
  };

  const submitExam = async () => {
    if (!activeExam || submitting) return;
    setSubmitting(true);
    try {
      const token = await getIdToken();
      const res = await devlearnFetch(`/api/exam-center/${encodeURIComponent(activeExam.id)}/submit`, {
        method: 'POST',
        idToken: token,
        studentName,
        body: JSON.stringify({ answers, timeTakenSeconds: elapsed }),
      });
      if (!res.ok) {
        showToast('Could not submit exam. Please retry.', 'error');
        return;
      }
      const data = (await res.json()) as {
        title: string;
        result: ExamResultSummary;
        reviewQuestions: UnifiedMcqItem[];
        selectedAnswers: Record<string, number>;
      };
      setSubmittedResult(data);
      setActiveExam(null);
      void loadMeta();
    } catch {
      showToast('Network error submitting exam.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openHistoryReview = async (id: string) => {
    try {
      const token = await getIdToken();
      const res = await devlearnFetch(`/api/exam-center/${encodeURIComponent(id)}/review`, { idToken: token, studentName });
      if (res.ok) {
        const data = (await res.json()) as {
          title: string;
          result: ExamResultSummary;
          reviewQuestions: UnifiedMcqItem[];
          selectedAnswers: Record<string, number>;
        };
        setSubmittedResult(data);
        setVisualizeMode(true);
      }
    } catch {
      showToast('Unable to open review.', 'error');
    }
  };

  // Visual Answer Explanation Mode
  if (submittedResult && visualizeMode) {
    return (
      <VisualAnswerReview
        title={submittedResult.title}
        questions={submittedResult.reviewQuestions}
        selectedAnswers={submittedResult.selectedAnswers}
        onClose={() => setVisualizeMode(false)}
      />
    );
  }

  // Post-Submission Summary Card
  if (submittedResult) {
    const r = submittedResult.result;
    return (
      <div className="space-y-6 pb-8">
        <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-br from-[#140B38] via-[#0B0622] to-[#062426] p-6 sm:p-8 space-y-5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
            Exam Verified via Stored Answer Key (Zero AI Cost)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">{submittedResult.title}</h1>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatTile label="Total" value={String(r.total)} tone="text-white" />
            <StatTile label="Correct" value={String(r.correct)} tone="text-emerald-300" />
            <StatTile label="Incorrect" value={String(r.incorrect)} tone="text-rose-300" />
            <StatTile label="Unanswered" value={String(r.unanswered)} tone="text-slate-300" />
            <StatTile label="Score" value={`${r.percentage}%`} tone="text-cyan-300" />
            <StatTile label="Time Taken" value={fmtTimer(r.timeTakenSeconds)} tone="text-amber-300" />
          </div>
          <p className="text-sm text-slate-200">
            Performance Level: <strong className="text-fuchsia-300">{r.performanceLevel}</strong>
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setVisualizeMode(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-cyan-500 via-violet-600 to-fuchsia-600 shadow-lg hover:brightness-110 cursor-pointer"
            >
              <Eye className="w-4 h-4" /> [CHECK ANSWERS – VISUALIZE MODE]
            </button>
            <button
              type="button"
              onClick={() => setSubmittedResult(null)}
              className="px-5 py-3 rounded-xl text-xs font-semibold border border-white/20 bg-white/5 text-white cursor-pointer"
            >
              Back to Exam Hub
            </button>
          </div>
        </div>

        {/* Topic-Wise Performance */}
        <div className="rounded-2xl border border-violet-400/25 bg-[#100926] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Topic-Wise Performance Breakdown</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {r.topicBreakdown.map((t) => (
              <div key={t.topic} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-200 font-medium">{t.topic}</span>
                  <span className="font-mono text-cyan-200">{t.correct}/{t.total} ({t.pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${t.pct >= 75 ? 'bg-emerald-400' : t.pct >= 45 ? 'bg-amber-400' : 'bg-rose-400'}`}
                    style={{ width: `${Math.max(4, t.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Active Exam Runner (Answer Keys Strictly Hidden)
  if (activeExam) {
    const q = activeExam.questions[qIndex];
    const answeredCount = Object.keys(answers).length;
    const unansweredCount = activeExam.totalQuestions - answeredCount;
    const pctDone = Math.round((answeredCount / Math.max(1, activeExam.totalQuestions)) * 100);

    return (
      <div className="space-y-5 pb-8">
        <div className="rounded-2xl border border-violet-400/35 bg-[#100926] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">{activeExam.title}</p>
            <p className="text-xs text-slate-300">
              Answered: <strong className="text-emerald-300">{answeredCount}</strong> · Unanswered:{' '}
              <strong className="text-amber-300">{unansweredCount}</strong> · Progress: <strong>{pctDone}%</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-100 text-xs font-mono font-bold">
              <Clock className="w-3.5 h-3.5" /> {fmtTimer(elapsed)}
            </span>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitExam()}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Verifying...' : 'Submit Exam'}
            </button>
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-3xl border border-violet-400/35 bg-[#110A2B] p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-fuchsia-300">Question {qIndex + 1} of {activeExam.totalQuestions}</span>
            <span className="px-2 py-0.5 rounded bg-violet-500/20 border border-violet-400/30 text-violet-100">{q.topic}</span>
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">{q.difficulty}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-white leading-relaxed">{q.question}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {q.options.map((opt, oi) => {
              const selected = answers[q.id] === oi;
              return (
                <button
                  key={oi}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                  className={`text-left rounded-xl border p-4 text-xs sm:text-sm transition-all cursor-pointer ${
                    selected
                      ? 'border-cyan-400 bg-cyan-500/20 text-white font-semibold shadow-md'
                      : 'border-white/10 bg-[#08041A] text-slate-200 hover:border-violet-400/60'
                  }`}
                >
                  <span className="font-mono font-bold text-cyan-300 mr-2">{LETTERS[oi]}.</span>
                  {opt}
                </button>
              );
            })}
          </div>
          <div className="flex justify-between pt-2">
            <button
              type="button"
              disabled={qIndex === 0}
              onClick={() => setQIndex((i) => Math.max(0, i - 1))}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-white/20 bg-white/5 text-white cursor-pointer disabled:opacity-40"
            >
              ← Previous
            </button>
            {qIndex < activeExam.totalQuestions - 1 ? (
              <button
                type="button"
                onClick={() => setQIndex((i) => Math.min(activeExam.totalQuestions - 1, i + 1))}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer"
              >
                Next Question →
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitExam()}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Review & Submit Exam'}
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <div className="rounded-2xl border border-white/10 bg-[#0C0720] p-4 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Question Navigation</p>
          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
            {activeExam.questions.map((item, idx) => {
              const isAns = typeof answers[item.id] === 'number';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setQIndex(idx)}
                  className={`w-8 h-8 rounded-lg text-[11px] font-mono font-bold border cursor-pointer ${
                    idx === qIndex ? 'ring-2 ring-cyan-300' : ''
                  } ${
                    isAns
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/15 bg-white/5 text-slate-400'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-10">
      <div className="rounded-3xl border border-violet-400/35 bg-gradient-to-br from-[#1B0E4E] via-[#0F082A] to-[#081A2E] p-6 sm:p-8 space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
          Balanced MCQ Assessment Suite · 0 Answer-Length Bias
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
          3-Round Interview MCQs, 500 Aptitude &amp; 500 Verbal Exams
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
          Every exam uses deterministic server-side randomization prioritizing unseen questions, balanced option lengths across A/B/C/D, instant answer-key scoring (zero Gemini credits), and full post-exam Visual Answer Explanation Mode.
        </p>
        {meta && (
          <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200">
              Aptitude Bank: {meta.counts.aptitudeBank} ({meta.counts.aptitudeTopics} topics · {meta.qualityReports.aptitude.flaggedLengthBias} length flags)
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
              Verbal Bank: {meta.counts.verbalBank} ({meta.counts.verbalTopics} topics · {meta.qualityReports.verbal.flaggedLengthBias} length flags)
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-400/40 text-violet-200">
              Seen Questions Tracked: {meta.seenQuestionCount}
            </span>
          </div>
        )}
      </div>

      {/* Role / Domain Selection for 3 Interview Rounds */}
      <div className="rounded-2xl border border-violet-400/25 bg-[#100926] p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">Configure Interview MCQ Target</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select value={domain} onChange={(e) => setDomain(e.target.value)} className="rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2 text-xs text-white">
            {(meta?.domains || ['Software Engineering', 'Data Science & AI', 'Data Analytics', 'Cloud & DevOps', 'Cybersecurity', 'Web & Frontend']).map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <input value={course} onChange={(e) => setCourse(e.target.value)} placeholder="Course name" className="rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2 text-xs text-white" />
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Target job role" className="rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2 text-xs text-white" />
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')} className="rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2 text-xs text-white">
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </div>

      {/* Three Clearly Separated Interview Round Cards */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-fuchsia-300" /> Three Interview MCQ Rounds
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ExamLaunchCard
            badge="ROUND 1"
            title="Course-Based Interview"
            countLabel="30 MCQs"
            difficulty="Beginner → Intermediate"
            desc="Covers core course fundamentals with balanced 4-option choices and instant topic scoring."
            busy={starting === 'interview_r1'}
            onStart={() => void startExam('interview_r1')}
            accent="border-emerald-400/40"
          />
          <ExamLaunchCard
            badge="ROUND 2"
            title="Real Interview Questions"
            countLabel="50 MCQs"
            difficulty="Intermediate → Advanced"
            desc="Frequently tested practical & conceptual interview questions matched to your role."
            busy={starting === 'interview_r2'}
            onStart={() => void startExam('interview_r2')}
            accent="border-cyan-400/40"
          />
          <ExamLaunchCard
            badge="ROUND 3"
            title="Domain-Based Interview"
            countLabel="100 MCQs"
            difficulty="Advanced Technical"
            desc="Deep domain scenarios, architecture trade-offs, debugging & senior-bar concepts."
            busy={starting === 'interview_r3'}
            onStart={() => void startExam('interview_r3')}
            accent="border-fuchsia-400/40"
          />
        </div>
      </section>

      {/* Aptitude (500) & Verbal (500) Exam Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-amber-400/40 bg-[#120A2B] p-6 space-y-3 flex flex-col">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase">
            <Brain className="w-4 h-4" /> Aptitude Bank · 500 Verified Questions
          </div>
          <h3 className="font-display text-xl font-bold text-white">Randomized Aptitude Exam (50 Questions)</h3>
          <p className="text-xs text-slate-300 leading-relaxed flex-1">
            Draws exactly 2 unique questions from each of 25 quantitative &amp; logical reasoning topics (50 total per exam), prioritizes unseen items, verifies math deterministically, and shows formulas + step-by-step calculations in Visual Mode.
          </p>
          <button
            type="button"
            disabled={starting !== null}
            onClick={() => void startExam('aptitude_50')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" /> {starting === 'aptitude_50' ? 'Generating Exam...' : 'Start 50-Question Aptitude Exam'}
          </button>
        </div>

        <div className="rounded-3xl border border-sky-400/40 bg-[#120A2B] p-6 space-y-3 flex flex-col">
          <div className="flex items-center gap-2 text-sky-300 text-xs font-bold uppercase">
            <BookOpen className="w-4 h-4" /> Verbal Ability Bank · 500 Verified Questions
          </div>
          <h3 className="font-display text-xl font-bold text-white">Randomized Verbal Exam (30 Questions)</h3>
          <p className="text-xs text-slate-300 leading-relaxed flex-1">
            Draws 30 unique questions across 20 English, grammar, comprehension, idiom &amp; syntax topics with a strict cap of max 3 questions per topic, prioritizing unseen items, plus grammar rules &amp; corrected sentences in Visual Mode.
          </p>
          <button
            type="button"
            disabled={starting !== null}
            onClick={() => void startExam('verbal_30')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" /> {starting === 'verbal_30' ? 'Generating Exam...' : 'Start 30-Question Verbal Exam'}
          </button>
        </div>
      </section>

      {/* Attempt History */}
      {meta && meta.history.length > 0 && (
        <section className="rounded-2xl border border-violet-400/25 bg-[#100926] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-300" /> Recent Verified Attempts
          </h2>
          <div className="space-y-2">
            {meta.history.map((h) => (
              <div key={h.id} className="rounded-xl border border-white/10 bg-[#08041A] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-white">{h.title}</p>
                  <p className="text-[11px] text-slate-400">
                    {h.submittedAt?.slice(0, 10)} · {h.result.correct}/{h.result.total} correct · {h.result.performanceLevel}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200">
                    {h.result.percentage}%
                  </span>
                  <button
                    type="button"
                    onClick={() => void openHistoryReview(h.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600/30 border border-violet-400/45 text-white cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Visualize Answers
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ExamLaunchCard({
  badge,
  title,
  countLabel,
  difficulty,
  desc,
  busy,
  onStart,
  accent,
}: {
  badge: string;
  title: string;
  countLabel: string;
  difficulty: string;
  desc: string;
  busy: boolean;
  onStart: () => void;
  accent: string;
}) {
  return (
    <div className={`rounded-2xl border ${accent} bg-[#100926] p-5 flex flex-col gap-3`}>
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-cyan-300">{badge}</span>
        <span className="px-2 py-0.5 rounded bg-white/10 text-white">{countLabel}</span>
      </div>
      <div>
        <h3 className="font-display text-base font-bold text-white">{title}</h3>
        <p className="text-[11px] text-fuchsia-300 font-semibold mt-0.5">{difficulty}</p>
      </div>
      <p className="text-xs text-slate-300 leading-relaxed flex-1">{desc}</p>
      <button
        type="button"
        disabled={busy}
        onClick={onStart}
        className="w-full py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
      >
        <ShieldCheck className="w-3.5 h-3.5" /> {busy ? 'Preparing...' : `Start ${countLabel}`}
      </button>
    </div>
  );
}

function StatTile({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-center">
      <p className={`font-display text-2xl font-extrabold ${tone}`}>{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}
