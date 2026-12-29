import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  ClipboardCheck,
  Clock,
  FolderGit2,
  Mic,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devlearnFetch } from '../lib/studentClient';
import { ACCELERATOR_ROLES } from '../data/projectAcceleratorCatalog';
import {
  COMPANY_STYLE_PATTERNS,
  INTERVIEW_CATEGORIES,
  INTERVIEW_DURATION_OPTIONS,
  INTERVIEW_LANGUAGES,
  INTERVIEW_MODES,
  INTERVIEW_STYLES,
  type InterviewCategory,
  type InterviewDifficulty,
  type InterviewDuration,
  type InterviewLanguage,
  type InterviewMode,
  type InterviewSessionRecord,
  type InterviewStyle,
} from '../types/interviewStudio';
import { InterviewMeetingRoom } from '../components/InterviewMeetingRoom';
import { InterviewReportView } from '../components/InterviewReportView';

interface OverviewPayload {
  stats: {
    totalSessions: number;
    completedSessions: number;
    overallAvg: number;
    communicationAvg: number;
    technicalAvg: number;
    readinessScore: number;
  };
  improvementHistory: Array<{ id: string; date: string; category: string; overall: number; technical: number; communication: number }>;
  suggestedPracticeAreas: string[];
  sessions: Array<{
    id: string;
    roleName: string;
    category: InterviewCategory;
    mode: InterviewMode;
    difficulty: InterviewDifficulty;
    language: InterviewLanguage;
    durationMinutes: number;
    elapsedSeconds: number;
    status: string;
    questionsAnswered: number;
    overallScore: number | null;
    startedAt: string;
  }>;
  studentProjects: Array<{ id: string; title: string; roleName: string; status: string; summary: string; tools: string[] }>;
}

type StudioView = 'home' | 'configure' | 'meeting' | 'report';

export function InterviewStudioPage() {
  const { navigate, user, profile, getIdToken, showToast } = useApp();
  const studentName = profile?.displayName || user?.displayName || 'Student';

  const [view, setView] = useState<StudioView>('home');
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [activeSession, setActiveSession] = useState<InterviewSessionRecord | null>(null);
  const [practiceTip, setPracticeTip] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastFailedAnswer, setLastFailedAnswer] = useState<{
    transcript: string;
    inputMode: 'voice' | 'text';
    elapsedSeconds: number;
    sessionNotes: string;
    clientTurnToken: string;
  } | null>(null);

  // Configuration state
  const [roleSlug, setRoleSlug] = useState('ai-engineer');
  const [experienceLevel, setExperienceLevel] = useState('Student / Fresher (0–1 yr)');
  const [category, setCategory] = useState<InterviewCategory>('AI Engineer Interview');
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('Intermediate');
  const [language, setLanguage] = useState<InterviewLanguage>('English');
  const [interviewStyle, setInterviewStyle] = useState<InterviewStyle>('Balanced Professional');
  const [interviewMode, setInterviewMode] = useState<InterviewMode>('Final Placement Simulation');
  const [durationMinutes, setDurationMinutes] = useState<InterviewDuration>(20);
  const [companyPattern, setCompanyPattern] = useState(COMPANY_STYLE_PATTERNS[0]);
  const [useStudentProjects, setUseStudentProjects] = useState(true);
  const [permittedIds, setPermittedIds] = useState<string[]>([]);

  const loadOverview = useCallback(async () => {
    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/interviews/overview', { idToken: token, studentName });
      if (res.ok) {
        const data = (await res.json()) as OverviewPayload;
        setOverview(data);
        if (permittedIds.length === 0 && data.studentProjects.length > 0) {
          setPermittedIds(data.studentProjects.map((p) => p.id));
        }
      }
    } catch {
      // ignore initial offline load
    }
  }, [getIdToken, studentName, permittedIds.length]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const startInterview = async () => {
    const role = ACCELERATOR_ROLES.find((r) => r.slug === roleSlug) || ACCELERATOR_ROLES[0];
    setStarting(true);
    setPracticeTip(null);
    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/interviews/start', {
        method: 'POST',
        idToken: token,
        studentName,
        body: JSON.stringify({
          roleSlug: role.slug,
          roleName: role.name,
          experienceLevel,
          category,
          difficulty,
          language,
          interviewStyle,
          interviewMode,
          durationMinutes,
          companyPattern: category === 'Company-Style Interview' ? companyPattern : undefined,
          useStudentProjects,
          permittedProjectIds: useStudentProjects ? permittedIds : [],
        }),
      });
      if (!res.ok) {
        showToast('Could not start interview session.', 'error');
        return;
      }
      const data = (await res.json()) as { session: InterviewSessionRecord };
      setActiveSession(data.session);
      setView('meeting');
    } catch {
      showToast('Network error starting interview.', 'error');
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAnswer = async (
    answerTranscript: string,
    inputMode: 'voice' | 'text',
    elapsedSeconds: number,
    sessionNotes: string,
    existingToken?: string
  ): Promise<boolean> => {
    if (!activeSession) return false;
    const clientTurnToken = existingToken || `tok_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const token = await getIdToken();
      const res = await devlearnFetch(`/api/interviews/${encodeURIComponent(activeSession.id)}/turn`, {
        method: 'POST',
        idToken: token,
        studentName,
        body: JSON.stringify({ answerTranscript, inputMode, elapsedSeconds, sessionNotes, clientTurnToken }),
      });
      if (!res.ok) {
        const msg = 'Could not submit answer right now. Your transcript is preserved — tap Retry.';
        setSubmitError(msg);
        setLastFailedAnswer({ transcript: answerTranscript, inputMode, elapsedSeconds, sessionNotes, clientTurnToken });
        showToast(msg, 'error');
        return false;
      }
      const data = (await res.json()) as { session: InterviewSessionRecord; practiceFeedback?: string | null };
      setActiveSession(data.session);
      setPracticeTip(data.practiceFeedback || null);
      setLastFailedAnswer(null);
      return true;
    } catch {
      const msg = 'Network connection dropped. Your answer is safe — tap Retry Last Answer.';
      setSubmitError(msg);
      setLastFailedAnswer({ transcript: answerTranscript, inputMode, elapsedSeconds, sessionNotes, clientTurnToken });
      showToast(msg, 'error');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryLastAnswer = async () => {
    if (!lastFailedAnswer) return;
    await handleSubmitAnswer(
      lastFailedAnswer.transcript,
      lastFailedAnswer.inputMode,
      lastFailedAnswer.elapsedSeconds,
      lastFailedAnswer.sessionNotes,
      lastFailedAnswer.clientTurnToken
    );
  };

  const handleEndInterview = async (elapsedSeconds: number, endedEarly: boolean) => {
    if (!activeSession) return;
    setCompleting(true);
    setSubmitError(null);
    try {
      const token = await getIdToken();
      const res = await devlearnFetch(`/api/interviews/${encodeURIComponent(activeSession.id)}/complete`, {
        method: 'POST',
        idToken: token,
        studentName,
        body: JSON.stringify({ elapsedSeconds, endedEarly }),
      });
      if (!res.ok) {
        showToast('Could not finalize interview report. Please try ending again.', 'error');
        setSubmitError('Failed to generate final report. Tap End Interview again to retry.');
        return;
      }
      const data = (await res.json()) as { session: InterviewSessionRecord };
      setActiveSession(data.session);
      setLastFailedAnswer(null);
      setView('report');
      void loadOverview();
    } catch {
      showToast('Network error finalizing report. Please retry.', 'error');
      setSubmitError('Network error while finalizing your report. Your answers remain saved.');
    } finally {
      setCompleting(false);
    }
  };

  const openSession = async (id: string) => {
    try {
      const token = await getIdToken();
      const res = await devlearnFetch(`/api/interviews/${encodeURIComponent(id)}`, { idToken: token, studentName });
      if (res.ok) {
        const data = (await res.json()) as { session: InterviewSessionRecord };
        setActiveSession(data.session);
        setView(data.session.status === 'active' ? 'meeting' : 'report');
      }
    } catch {
      showToast('Failed to load session.', 'error');
    }
  };

  const deleteSession = async (id: string) => {
    try {
      const token = await getIdToken();
      const res = await devlearnFetch(`/api/interviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        idToken: token,
        studentName,
      });
      if (res.ok) {
        showToast('Interview record deleted.', 'info');
        if (activeSession?.id === id) {
          setActiveSession(null);
          setView('home');
        }
        void loadOverview();
      }
    } catch {
      showToast('Could not delete record.', 'error');
    }
  };

  const togglePermittedProject = (id: string) => {
    setPermittedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const stats = overview?.stats || {
    totalSessions: 0,
    completedSessions: 0,
    overallAvg: 0,
    communicationAvg: 0,
    technicalAvg: 0,
    readinessScore: 0,
  };

  if (view === 'meeting' && activeSession) {
    return (
      <InterviewMeetingRoom
        session={activeSession}
        practiceTip={practiceTip}
        submitting={submitting}
        completing={completing}
        submitError={submitError}
        onRetryLastAnswer={lastFailedAnswer ? handleRetryLastAnswer : undefined}
        onSubmitAnswer={handleSubmitAnswer}
        onEndInterview={handleEndInterview}
      />
    );
  }

  if (view === 'report' && activeSession) {
    return (
      <InterviewReportView
        session={activeSession}
        onBack={() => setView('home')}
        onRestartSimilar={() => setView('configure')}
        onDelete={() => deleteSession(activeSession.id)}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-fuchsia-300">
            NEXORA AI Interview Meeting Studio
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Practice Like It&apos;s Real. Prepare Like a Professional.
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setView('home')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              view === 'home' ? 'sidebar-active-glow text-white' : 'bg-[#100926] border border-violet-400/25 text-slate-200'
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setView('configure')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
              view === 'configure' ? 'sidebar-active-glow text-white' : 'explore-cta text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> Start New Interview
          </button>
        </div>
      </div>

      {view === 'home' && (
        <div className="space-y-6">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-3xl border border-violet-400/35 bg-gradient-to-br from-[#1C0E4E] via-[#10082B] to-[#08132B] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-200">
                <Mic className="w-3.5 h-3.5" /> Voice + Text · 20–60 Min Full Sessions · EN / TE / HI
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-extrabold text-white">
                Conversational AI Interviewer with Live Follow-Ups &amp; Evidence Reports
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Speak naturally with your AI interviewer across 6 realistic stages (Introduction, Fundamentals, Technical Scenarios, Project Discussion, Behavioral STAR, and Closing). Supports real microphone waveforms, instant text fallback, and links your permitted NEXORA projects.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setView('configure')}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-white explore-cta cursor-pointer inline-flex items-center gap-2"
                >
                  <Play className="w-4 h-4" /> Start New Interview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('AI Engineer Interview');
                    setInterviewMode('Final Placement Simulation');
                    setDurationMinutes(20);
                    setView('configure');
                  }}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-cyan-400/40 bg-cyan-500/15 text-cyan-100 cursor-pointer"
                >
                  Recommended: 20-Min AI Placement Sim
                </button>
              </div>
            </div>
          </div>

          {/* 3-Round MCQ Exams + 500 Aptitude + 500 Verbal Banner */}
          <div className="rounded-2xl border border-cyan-400/40 bg-gradient-to-r from-[#0A1E38] via-[#130B35] to-[#230C42] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200">
                <ClipboardCheck className="w-3.5 h-3.5" /> Zero-Latency Answer Key Verification · Visual Answer Mode
              </span>
              <h3 className="font-headline text-base sm:text-lg font-extrabold text-white">
                3-Round Interview MCQs + 500 Aptitude &amp; 500 Verbal Exams
              </h3>
              <p className="text-xs text-slate-200">
                Round 1 (30 course MCQs), Round 2 (50 real interview MCQs), Round 3 (100 domain MCQs), plus randomized Aptitude (50/500 balanced across 25 topics) and Verbal Ability (30/500 across 20 topics) with step-by-step Visual Answer Review.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/exams')}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            >
              <ClipboardCheck className="w-4 h-4" /> Open Exam Center →
            </button>
          </div>

          {/* Resume Active Session Banner */}
          {overview?.sessions.find((s) => s.status === 'active') && (() => {
            const active = overview.sessions.find((s) => s.status === 'active')!;
            return (
              <div className="rounded-2xl border border-emerald-400/40 bg-emerald-950/25 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Active Session Ready to Resume</p>
                  <p className="text-xs font-semibold text-white">
                    {active.roleName} · {active.category} ({active.questionsAnswered} answered · {Math.floor(active.elapsedSeconds / 60)}m elapsed)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void openSession(active.id)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500/25 border border-emerald-400/60 text-emerald-100 hover:bg-emerald-500/35 cursor-pointer"
                >
                  Resume Session →
                </button>
              </div>
            );
          })()}

          {/* KPI Dashboard */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <MetricTile label="Interview Readiness" value={`${stats.readinessScore}%`} tone="text-fuchsia-300" />
            <MetricTile label="Technical Skills" value={`${stats.technicalAvg}%`} tone="text-cyan-300" />
            <MetricTile label="Communication Skills" value={`${stats.communicationAvg}%`} tone="text-emerald-300" />
            <MetricTile label="Completed Sessions" value={String(stats.completedSessions)} tone="text-amber-300" />
          </div>

          {/* Choose Interview Category */}
          <div className="space-y-3">
            <h3 className="font-headline text-base font-bold text-white">Choose Interview Category ({INTERVIEW_CATEGORIES.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {INTERVIEW_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setView('configure');
                  }}
                  className="text-left rounded-2xl border border-violet-400/25 bg-[#110A2B]/85 p-4 hover:border-fuchsia-400/60 transition-colors cursor-pointer space-y-1.5"
                >
                  <p className="text-xs font-bold text-white leading-snug">{cat}</p>
                  <p className="text-[11px] text-cyan-300 font-semibold">Configure 20–60m →</p>
                </button>
              ))}
            </div>
          </div>

          {/* Improvement History & Suggested Practice */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-2xl border border-violet-400/25 bg-[#100926]/90 p-5 space-y-3">
              <h3 className="font-headline text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-cyan-300" /> Improvement History
              </h3>
              {overview && overview.improvementHistory.length > 0 ? (
                <div className="flex items-end gap-2 h-36 pt-4">
                  {overview.improvementHistory.map((h) => (
                    <div key={h.id} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-[10px] font-bold text-cyan-200">{h.overall}%</span>
                      <div className="w-full rounded-t-lg bg-gradient-to-t from-violet-600 via-fuchsia-500 to-cyan-400" style={{ height: `${Math.max(12, h.overall)}%` }} />
                      <span className="text-[9px] text-slate-400 truncate max-w-full">{h.date.slice(5)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-8 text-center">Complete your first interview session to chart technical and communication growth here.</p>
              )}
            </div>
            <div className="lg:col-span-5 rounded-2xl border border-violet-400/25 bg-[#100926]/90 p-5 space-y-3">
              <h3 className="font-headline text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" /> Suggested Practice Areas
              </h3>
              {overview && overview.suggestedPracticeAreas.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {overview.suggestedPracticeAreas.map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => navigate(`/academy?q=${encodeURIComponent(area)}`)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-100 hover:border-white cursor-pointer"
                    >
                      {area} → Revise
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Practice concepts from your real answers will appear here after your first session.</p>
              )}
              <button
                type="button"
                onClick={() => navigate('/game-arena')}
                className="w-full mt-2 py-2 rounded-xl text-xs font-semibold border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-100 cursor-pointer"
              >
                Warm up in Career Game Arena →
              </button>
            </div>
          </div>

          {/* Previous Interviews */}
          <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/90 p-5 space-y-3">
            <h3 className="font-headline text-base font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-300" /> Previous Interviews
            </h3>
            {!overview || overview.sessions.length === 0 ? (
              <p className="text-xs text-slate-400">No saved interview sessions yet. Start your first 20-minute meeting above.</p>
            ) : (
              <div className="space-y-2">
                {overview.sessions.map((s) => (
                  <div key={s.id} className="rounded-xl border border-white/10 bg-[#08041A] p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-white">{s.roleName} · {s.category}</p>
                      <p className="text-[11px] text-slate-400">
                        {s.mode} · {s.language} · {s.durationMinutes}m target · {s.questionsAnswered} answered · {s.startedAt.slice(0, 10)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.overallScore !== null && (
                        <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200">
                          {s.overallScore}%
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void openSession(s.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600/30 border border-violet-400/40 text-white cursor-pointer"
                      >
                        {s.status === 'active' ? 'Resume' : 'View Report'}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete interview"
                        onClick={() => void deleteSession(s.id)}
                        className="p-1.5 rounded-lg border border-rose-400/30 text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'configure' && (
        <div className="rounded-3xl border border-violet-400/30 bg-[#110A2B]/95 p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-headline text-xl font-bold text-white">Configure Your AI Interview Session</h2>
            <p className="text-xs text-slate-400 mt-1">
              20 minutes is the minimum full interview target. You can always pause (Practice Mode) or end early at any time.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Career Role">
              <select value={roleSlug} onChange={(e) => setRoleSlug(e.target.value)} className="w-full rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2.5 text-xs text-white">
                {ACCELERATOR_ROLES.map((r) => (
                  <option key={r.slug} value={r.slug}>{r.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Interview Category">
              <select value={category} onChange={(e) => setCategory(e.target.value as InterviewCategory)} className="w-full rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2.5 text-xs text-white">
                {INTERVIEW_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Experience Level">
              <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)} className="w-full rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2.5 text-xs text-white">
                <option>Student / Fresher (0–1 yr)</option>
                <option>Intern Candidate</option>
                <option>Junior Engineer (1–2 yrs)</option>
                <option>Early Career (2–4 yrs)</option>
              </select>
            </Field>
            <Field label="Difficulty">
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as InterviewDifficulty)} className="w-full rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2.5 text-xs text-white">
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </Field>
            <Field label="Preferred Language">
              <select value={language} onChange={(e) => setLanguage(e.target.value as InterviewLanguage)} className="w-full rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2.5 text-xs text-white">
                {INTERVIEW_LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </Field>
            <Field label="Interviewer Style">
              <select value={interviewStyle} onChange={(e) => setInterviewStyle(e.target.value as InterviewStyle)} className="w-full rounded-xl border border-violet-400/30 bg-[#08041A] px-3 py-2.5 text-xs text-white">
                {INTERVIEW_STYLES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </Field>
          </div>

          {category === 'Company-Style Interview' && (
            <Field label="Configurable Practice Pattern (Not official or current company questions)">
              <select value={companyPattern} onChange={(e) => setCompanyPattern(e.target.value)} className="w-full rounded-xl border border-cyan-400/35 bg-[#08041A] px-3 py-2.5 text-xs text-white">
                {COMPANY_STYLE_PATTERNS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </Field>
          )}

          {/* Mode Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-200">Interview Mode</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {INTERVIEW_MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setInterviewMode(m.key)}
                  className={`text-left rounded-xl p-3 border cursor-pointer transition-all ${
                    interviewMode === m.key
                      ? 'border-fuchsia-400 bg-fuchsia-500/15 text-white'
                      : 'border-white/10 bg-[#08041A] text-slate-300 hover:border-violet-400/50'
                  }`}
                >
                  <p className="text-xs font-bold">{m.key}</p>
                  <p className="text-[11px] opacity-75 mt-0.5">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Session Duration (20 min min) */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-300" /> Session Duration Target (20 min minimum)
            </label>
            <div className="flex flex-wrap gap-2">
              {INTERVIEW_DURATION_OPTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDurationMinutes(d)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    durationMinutes === d
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : 'border-white/15 bg-[#08041A] text-slate-300'
                  }`}
                >
                  {d} Minutes
                </button>
              ))}
            </div>
          </div>

          {/* Student Project Integration (Explicit Consent) */}
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/20 p-4 space-y-2.5">
            <label className="flex items-center gap-2 text-xs font-bold text-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={useStudentProjects}
                onChange={(e) => setUseStudentProjects(e.target.checked)}
                className="accent-emerald-400"
              />
              <FolderGit2 className="w-4 h-4" /> Allow AI interviewer to ask questions about my NEXORA projects
            </label>
            {useStudentProjects && overview && overview.studentProjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                {overview.studentProjects.map((p) => (
                  <label key={p.id} className="flex items-start gap-2 text-[11px] text-slate-200 bg-black/25 rounded-lg p-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permittedIds.includes(p.id)}
                      onChange={() => togglePermittedProject(p.id)}
                      className="mt-0.5 accent-emerald-400"
                    />
                    <span><strong>{p.title}</strong> ({p.roleName})</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">
                Save or start builds inside 5X Projects to link them directly into your Project Discussion stage.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              disabled={starting}
              onClick={() => void startInterview()}
              className="px-6 py-3 rounded-xl text-sm font-bold text-white explore-cta cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Mic className="w-4 h-4" /> {starting ? 'Entering Meeting Room...' : `Enter ${durationMinutes}-Min Meeting Room`}
            </button>
            <button
              type="button"
              onClick={() => setView('home')}
              className="px-5 py-3 rounded-xl text-sm font-semibold border border-white/20 text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricTile({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/85 p-4">
      <p className={`font-headline text-2xl font-extrabold ${tone}`}>{value}</p>
      <p className="text-[11px] text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-200">{label}</label>
      {children}
    </div>
  );
}
