import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderGit2,
  Gauge,
  Globe,
  Info,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devlearnFetch } from '../lib/studentClient';
import type { CareerRole, RoadmapSkill, VideoLanguage } from '../types';

// Shared styling helpers matching DEVLEARN cosmic midnight theme
const CARD_CLS =
  'rounded-2xl border border-white/10 bg-[#121629]/80 p-5 sm:p-6 shadow-xl shadow-black/25 backdrop-blur-md';
const INPUT_CLS =
  'w-full rounded-xl border border-white/10 bg-[#0b0e1a] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20';
const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50';
const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50';

// ============================================================================
// 1. AI CAREER GAP ANALYZER (/gap-analyzer)
// ============================================================================
interface GapResult {
  targetCareer: string;
  readinessPct: number;
  existingMatched: string[];
  missingSkills: string[];
  recommendedSkills: string[];
  proficiencyNote: string;
  aiSummary: string;
}

export function CareerGapAnalyzerPage() {
  const { careers, navigate, getIdToken, profile, showToast } = useApp();
  const [selectedCareerId, setSelectedCareerId] = useState<string>(careers[0]?.id || 'software-engineer');
  const [skillsText, setSkillsText] = useState<string>('HTML, CSS, Git, Python');
  const [education, setEducation] = useState<string>('');
  const [experience, setExperience] = useState<string>('');
  const [useAi, setUseAi] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GapResult | null>(null);
  const [error, setError] = useState<string>('');

  const selectedCareer: CareerRole | undefined = useMemo(
    () => careers.find((c) => c.id === selectedCareerId) || careers[0],
    [careers, selectedCareerId]
  );

  const requiredSkills = useMemo(() => {
    if (!selectedCareer) return [];
    const combined = [
      ...selectedCareer.requiredSkills,
      ...selectedCareer.technologies.slice(0, 6),
      ...selectedCareer.languages.slice(0, 4),
    ];
    return Array.from(new Set(combined.map((s) => s.trim()).filter(Boolean))).slice(0, 20);
  }, [selectedCareer]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCareer) return;
    setError('');
    setLoading(true);
    try {
      const existingSkills = skillsText
        .split(/[,\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const token = await getIdToken();
      const res = await devlearnFetch('/api/ai/career-gap', {
        method: 'POST',
        idToken: token,
        studentName: profile?.displayName,
        body: JSON.stringify({
          targetCareer: selectedCareer.title,
          requiredSkills,
          existingSkills,
          education,
          experience,
          useAi,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze skill gap.');
      setResult(data as GapResult);
      showToast('Career gap report generated.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze career gap.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">
            DEVLEARN Career Intelligence
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            AI Career Gap Analyzer
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Compare your current self-reported skills against target role requirements to surface missing skills,
            learning priorities, and a focused next-step roadmap.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => navigate('/proof-of-skill')} className={BTN_SECONDARY}>
            <ClipboardCheck className="h-4 w-4 text-emerald-400" />
            Prove Skills
          </button>
          <button onClick={() => navigate('/execution-engine')} className={BTN_SECONDARY}>
            <CalendarDays className="h-4 w-4 text-cyan-400" />
            Build Study Plan
          </button>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <span>
          <strong>Honesty Notice:</strong> Skills entered here are strictly <strong>self-reported</strong> and are not
          marked as verified. Complete DEVLEARN Proof-of-Skill assignments or 3-round Assessment Center exams to prove proficiency.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleAnalyze} className={`${CARD_CLS} lg:col-span-5 space-y-4`}>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Target Career Role</label>
            <select
              value={selectedCareerId}
              onChange={(e) => setSelectedCareerId(e.target.value)}
              className={INPUT_CLS}
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Existing Skills (comma or newline separated)
            </label>
            <textarea
              rows={3}
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="e.g., Python, SQL, Git, React, Linux"
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Education Background</label>
            <input
              type="text"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              placeholder="e.g., B.Tech CSE 3rd Year"
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Experience / Projects</label>
            <textarea
              rows={2}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="e.g., Built a REST API mini project, 1 college hackathon"
              className={INPUT_CLS}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={useAi}
              onChange={(e) => setUseAi(e.target.checked)}
              className="h-4 w-4 rounded accent-violet-500"
            />
            <span>Include AI-generated 4-step action plan (uses Gemini when configured)</span>
          </label>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className={`${BTN_PRIMARY} w-full`}>
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Target className="h-4 w-4" />}
            {loading ? 'Analyzing Skills...' : 'Analyze Career Gap'}
          </button>

          {selectedCareer && (
            <div className="pt-2 border-t border-white/10">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Role Benchmark ({requiredSkills.length} Skills)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {requiredSkills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}
        </form>

        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <div className={`${CARD_CLS} flex min-h-[380px] flex-col items-center justify-center text-center`}>
              <Gauge className="h-12 w-12 text-violet-400/70" />
              <h2 className="mt-4 text-lg font-semibold text-white">Ready to Analyze Your Skill Gap</h2>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                Select your target career role and enter your current self-reported skills to generate a structured gap
                matrix and prioritized roadmap.
              </p>
            </div>
          ) : (
            <>
              <div className={CARD_CLS}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-400">Self-Reported Alignment</p>
                    <h2 className="mt-1 text-2xl font-bold text-white">{result.targetCareer}</h2>
                  </div>
                  <div className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl border border-violet-400/40 bg-violet-500/15">
                    <span className="text-2xl font-bold text-violet-200">{result.readinessPct}%</span>
                    <span className="text-[10px] uppercase tracking-wider text-violet-300">Match</span>
                  </div>
                </div>
                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${result.readinessPct}%` }}
                  />
                </div>
                <p className="mt-3 text-xs text-amber-200/90">{result.proficiencyNote}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className={CARD_CLS}>
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <h3 className="text-sm font-semibold">Matched (Self-Reported)</h3>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {result.existingMatched.length > 0 ? (
                      result.existingMatched.map((s) => (
                        <span
                          key={s}
                          className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-200"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400">No direct overlaps detected yet.</p>
                    )}
                  </div>
                </div>

                <div className={CARD_CLS}>
                  <div className="flex items-center gap-2 text-rose-300">
                    <AlertTriangle className="h-4 w-4" />
                    <h3 className="text-sm font-semibold">Missing Skills</h3>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {result.missingSkills.length > 0 ? (
                      result.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-200"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <p className="text-xs text-emerald-300">All listed benchmark skills covered — validate them via exams!</p>
                    )}
                  </div>
                </div>
              </div>

              <div className={CARD_CLS}>
                <div className="flex items-center gap-2 text-cyan-300">
                  <Sparkles className="h-4 w-4" />
                  <h3 className="text-sm font-semibold">Top Learning Priorities</h3>
                </div>
                <ol className="mt-3 space-y-2">
                  {result.recommendedSkills.map((s, idx) => (
                    <li
                      key={s}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-slate-200"
                    >
                      <span>
                        <span className="mr-2 font-mono text-xs text-violet-300">#{idx + 1}</span>
                        {s}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/academy?q=${encodeURIComponent(s)}`)}
                        className="text-xs font-medium text-cyan-300 hover:underline"
                      >
                        Find Tutorials →
                      </button>
                    </li>
                  ))}
                </ol>

                {result.aiSummary && (
                  <div className="mt-4 rounded-xl border border-violet-400/25 bg-violet-500/10 p-4">
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-violet-200">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI-Suggested Study Plan
                    </p>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-slate-200">{result.aiSummary}</p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={() => navigate('/roadmaps')} className={BTN_PRIMARY}>
                    Open Visual Roadmap
                  </button>
                  <button type="button" onClick={() => navigate('/assessments')} className={BTN_SECONDARY}>
                    <Award className="h-4 w-4 text-amber-300" />
                    Take 3-Round Exam
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. PROOF-OF-SKILL SYSTEM (/proof-of-skill)
// ============================================================================
interface ProofSubmissionResult {
  submission: {
    id: string;
    skillName: string;
    score: number;
    evaluatorType: 'ai_assisted' | 'automated_rubric';
    feedback: string;
    rubricBreakdown: Array<{ criterion: string; met: boolean; note: string }>;
    submittedAt: string;
  };
  disclaimer: string;
}

const QUIZ_CHOICES = [
  {
    q: 'What makes a practical project submission verifiable for reviewers?',
    options: [
      'A private screenshot without code',
      'A public repository with README, clean commits, and working demo',
      'Listing the skill name on a resume only',
      'Copying a tutorial verbatim without testing',
    ],
    answer: 1,
  },
  {
    q: 'Which practice best demonstrates mastery of a core technical skill?',
    options: [
      'Explaining trade-offs, edge cases, and test results in your notes',
      'Memorizing definitions without building',
      'Skipping error handling',
      'Avoiding documentation',
    ],
    answer: 0,
  },
  {
    q: 'What is the difference between AI-assisted rubric review and independent verification?',
    options: [
      'There is no difference',
      'AI-assisted feedback checks structure/clarity only; verified badges require independent assessment',
      'AI review guarantees job placement',
      'Self-reported skills are automatically verified',
    ],
    answer: 1,
  },
];

export function ProofOfSkillPage() {
  const { careers, getIdToken, profile, showToast, navigate } = useApp();
  const [careerId, setCareerId] = useState<string>(careers[0]?.id || 'software-engineer');
  const selectedCareer = useMemo(
    () => careers.find((c) => c.id === careerId) || careers[0],
    [careers, careerId]
  );
  const [skillId, setSkillId] = useState<string>(selectedCareer?.roadmap[0]?.id || '');
  const selectedSkill: RoadmapSkill | undefined = useMemo(
    () => selectedCareer?.roadmap.find((s) => s.id === skillId) || selectedCareer?.roadmap[0],
    [selectedCareer, skillId]
  );

  useEffect(() => {
    if (selectedCareer && !selectedCareer.roadmap.some((s) => s.id === skillId)) {
      setSkillId(selectedCareer.roadmap[0]?.id || '');
    }
  }, [selectedCareer, skillId]);

  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [evalResult, setEvalResult] = useState<ProofSubmissionResult | null>(null);
  const [error, setError] = useState('');

  const quizScorePct = useMemo(() => {
    let correct = 0;
    QUIZ_CHOICES.forEach((item, idx) => {
      if (quizAnswers[idx] === item.answer) correct += 1;
    });
    return Math.round((correct / QUIZ_CHOICES.length) * 100);
  }, [quizAnswers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCareer || !selectedSkill) return;
    setError('');
    setSubmitting(true);
    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/proof/evaluate', {
        method: 'POST',
        idToken: token,
        studentName: profile?.displayName,
        body: JSON.stringify({
          skillId: selectedSkill.id,
          skillName: selectedSkill.title,
          careerId: selectedCareer.id,
          githubUrl,
          liveUrl,
          notes,
          fileName,
          quizScorePct,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Evaluation failed.');
      setEvalResult(data as ProofSubmissionResult);
      showToast('Submission evaluated by rubric.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate submission.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
            DEVLEARN Career Intelligence
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">Proof-of-Skill System</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Convert roadmap nodes into tangible portfolio proof through mini-projects, quick checks, GitHub repository
            links, and transparent rubric evaluation.
          </p>
        </div>
        <button onClick={() => navigate('/assessments')} className={BTN_SECONDARY}>
          <Award className="h-4 w-4 text-amber-300" />
          Go to Certified Exams
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Skill Details & Mini Project */}
        <div className="lg:col-span-5 space-y-5">
          <div className={`${CARD_CLS} space-y-4`}>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Career Track</label>
              <select
                value={careerId}
                onChange={(e) => setCareerId(e.target.value)}
                className={INPUT_CLS}
              >
                {careers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Roadmap Skill Assignment</label>
              <select
                value={selectedSkill?.id || ''}
                onChange={(e) => setSkillId(e.target.value)}
                className={INPUT_CLS}
              >
                {selectedCareer?.roadmap.map((node) => (
                  <option key={node.id} value={node.id}>
                    [{node.level}] {node.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedSkill && (
            <div className={`${CARD_CLS} space-y-4`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-white">{selectedSkill.title}</h2>
                <span className="rounded-md border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 text-[11px] font-medium text-violet-200">
                  {selectedSkill.level}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">{selectedSkill.summary}</p>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Learning Objectives</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  {selectedSkill.subtopics.slice(0, 4).map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Practical Tasks</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  {(selectedSkill.practiceExercises.length > 0
                    ? selectedSkill.practiceExercises
                    : [`Build a small working demo demonstrating ${selectedSkill.title}.`]
                  ).map((ex) => (
                    <li key={ex} className="flex items-start gap-2">
                      <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{ex}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/10 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-fuchsia-300">Mini Project Brief</p>
                <p className="mt-1 text-xs text-slate-200">
                  {selectedSkill.projectIdea || `Create and publish a focused project applying ${selectedSkill.title}.`}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Quiz + Submission + Evaluation */}
        <div className="lg:col-span-7 space-y-5">
          <form onSubmit={handleSubmit} className={`${CARD_CLS} space-y-5`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">Quick Concept Check</h2>
              <span className="text-xs font-medium text-violet-300">Quiz Score: {quizScorePct}%</span>
            </div>

            <div className="space-y-4">
              {QUIZ_CHOICES.map((item, idx) => (
                <div key={item.q} className="rounded-xl border border-white/10 bg-[#0b0e1a]/70 p-3.5">
                  <p className="text-xs font-medium text-slate-200">
                    {idx + 1}. {item.q}
                  </p>
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {item.options.map((opt, optIdx) => {
                      const active = quizAnswers[idx] === optIdx;
                      return (
                        <button
                          type="button"
                          key={opt}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [idx]: optIdx }))}
                          className={`rounded-lg border px-3 py-2 text-left text-[11px] transition ${
                            active
                              ? 'border-violet-400 bg-violet-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 pt-5 space-y-4">
              <h2 className="text-base font-semibold text-white">Submit Your Proof</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">GitHub Repository URL</label>
                  <input
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username/repo"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Live Demo / Video URL</label>
                  <input
                    type="url"
                    value={liveUrl}
                    onChange={(e) => setLiveUrl(e.target.value)}
                    placeholder="https://your-demo.example.com"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Assignment File Reference (optional)
                </label>
                <input
                  type="file"
                  onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                  className="block w-full rounded-xl border border-white/10 bg-[#0b0e1a] px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-600/80 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
                />
                {fileName && <p className="mt-1 text-[11px] text-slate-400">Selected artifact: {fileName}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Implementation Notes & Approach (40+ chars for full rubric credit)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe architecture, tools used, challenges solved, and how you tested your solution..."
                  className={INPUT_CLS}
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting} className={`${BTN_PRIMARY} w-full`}>
                {submitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <FolderGit2 className="h-4 w-4" />}
                {submitting ? 'Evaluating Rubric...' : 'Submit & Run Rubric Evaluation'}
              </button>
            </div>
          </form>

          {evalResult && (
            <div className={`${CARD_CLS} space-y-4 border-violet-400/30`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                    <Sparkles className="h-3 w-3" />
                    {evalResult.submission.evaluatorType === 'ai_assisted'
                      ? 'AI-Assisted Evaluation'
                      : 'Automated Rubric Check'}
                  </span>
                  <h3 className="mt-1.5 text-lg font-bold text-white">
                    {evalResult.submission.skillName} — {evalResult.submission.score}/100
                  </h3>
                </div>
                <span className="text-xs text-slate-400">
                  Submission ID: <span className="font-mono text-slate-200">{evalResult.submission.id}</span>
                </span>
              </div>

              <p className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs leading-relaxed text-slate-200">
                {evalResult.submission.feedback}
              </p>

              <div className="space-y-2">
                {evalResult.submission.rubricBreakdown.map((item) => (
                  <div
                    key={item.criterion}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#0b0e1a]/70 p-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-white">{item.criterion}</p>
                      <p className="mt-0.5 text-slate-400">{item.note}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        item.met ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {item.met ? 'Met' : 'Needs Work'}
                    </span>
                  </div>
                ))}
              </div>

              <p className="flex items-start gap-2 text-[11px] text-amber-200/90">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {evalResult.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. PERSONAL CAREER EXECUTION ENGINE (/execution-engine)
// ============================================================================
interface StudyTask {
  id: string;
  week: number;
  day: number;
  dateLabel: string;
  title: string;
  focusHours: number;
  status: 'todo' | 'done' | 'missed';
}

interface StoredStudyPlan {
  careerId: string;
  careerTitle: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  dailyHours: number;
  language: VideoLanguage;
  targetDate: string;
  generatedAt: string;
  tasks: StudyTask[];
}

const PLAN_STORAGE_KEY = 'devlearn_study_plan';

export function ExecutionEnginePage() {
  const { careers, preferredLanguage, showToast, navigate } = useApp();
  const [careerId, setCareerId] = useState(careers[0]?.id || 'software-engineer');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [dailyHours, setDailyHours] = useState<number>(2);
  const [language, setLanguage] = useState<VideoLanguage>(preferredLanguage);
  const [targetDate, setTargetDate] = useState<string>(() => {
    const d = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });

  const [plan, setPlan] = useState<StoredStudyPlan | null>(() => {
    try {
      const raw = localStorage.getItem(PLAN_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as StoredStudyPlan) : null;
    } catch {
      return null;
    }
  });

  const savePlan = (next: StoredStudyPlan | null) => {
    setPlan(next);
    try {
      if (next) localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(next));
      else localStorage.removeItem(PLAN_STORAGE_KEY);
    } catch {
      // ignore storage quota errors
    }
  };

  const generatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const career = careers.find((c) => c.id === careerId) || careers[0];
    if (!career) return;

    const nodes = career.roadmap.slice(0, 12);
    const orderedNodes =
      level === 'Advanced'
        ? [...nodes].reverse()
        : level === 'Intermediate'
        ? nodes.filter((n) => n.level !== 'Beginner').concat(nodes.filter((n) => n.level === 'Beginner'))
        : nodes;

    const start = new Date();
    const tasks: StudyTask[] = orderedNodes.slice(0, 14).map((node, idx) => {
      const dt = new Date(start.getTime() + idx * 24 * 60 * 60 * 1000);
      return {
        id: `task-${Date.now()}-${idx}`,
        week: Math.floor(idx / 7) + 1,
        day: idx + 1,
        dateLabel: dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        title: `${node.title} (${language} tutorial + notes)`,
        focusHours: dailyHours,
        status: 'todo',
      };
    });

    const next: StoredStudyPlan = {
      careerId: career.id,
      careerTitle: career.title,
      level,
      dailyHours,
      language,
      targetDate,
      generatedAt: new Date().toISOString(),
      tasks,
    };
    savePlan(next);
    showToast('Personalized execution schedule created.', 'success');
  };

  const setTaskStatus = (taskId: string, status: StudyTask['status']) => {
    if (!plan) return;
    const next = {
      ...plan,
      tasks: plan.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
    };
    savePlan(next);
  };

  const rescheduleMissed = () => {
    if (!plan) return;
    const missed = plan.tasks.filter((t) => t.status === 'missed');
    if (missed.length === 0) {
      showToast('No missed tasks to reschedule.', 'info');
      return;
    }
    const active = plan.tasks.filter((t) => t.status !== 'missed');
    const lastDay = active.length > 0 ? active[active.length - 1].day : 0;
    const start = new Date();
    const shifted = missed.map((t, idx) => {
      const newDay = lastDay + idx + 1;
      const dt = new Date(start.getTime() + (newDay - 1) * 24 * 60 * 60 * 1000);
      return {
        ...t,
        day: newDay,
        week: Math.floor((newDay - 1) / 7) + 1,
        dateLabel: dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        status: 'todo' as const,
      };
    });
    savePlan({ ...plan, tasks: [...active, ...shifted] });
    showToast(`Rescheduled ${missed.length} missed task(s) to the end of your plan.`, 'success');
  };

  const stats = useMemo(() => {
    if (!plan || plan.tasks.length === 0) return { done: 0, missed: 0, total: 0, pct: 0, hoursDone: 0 };
    const done = plan.tasks.filter((t) => t.status === 'done').length;
    const missed = plan.tasks.filter((t) => t.status === 'missed').length;
    const total = plan.tasks.length;
    return { done, missed, total, pct: Math.round((done / total) * 100), hoursDone: done * plan.dailyHours };
  }, [plan]);

  const weeks = useMemo(() => {
    if (!plan) return [];
    const map = new Map<number, StudyTask[]>();
    plan.tasks.forEach((t) => {
      const arr = map.get(t.week) || [];
      arr.push(t);
      map.set(t.week, arr);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [plan]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            DEVLEARN Career Intelligence
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            Personal Career Execution Engine
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Generate a daily and weekly study schedule from your target career roadmap, track completion, and
            automatically reschedule missed sessions. Saved locally in your browser.
          </p>
        </div>
        {plan && stats.missed > 0 && (
          <button onClick={rescheduleMissed} className={BTN_PRIMARY}>
            <RefreshCw className="h-4 w-4" />
            Reschedule {stats.missed} Missed Task{stats.missed > 1 ? 's' : ''}
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={generatePlan} className={`${CARD_CLS} lg:col-span-4 space-y-4 h-fit`}>
          <h2 className="text-base font-semibold text-white">Configure Your Schedule</h2>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Target Career</label>
            <select value={careerId} onChange={(e) => setCareerId(e.target.value)} className={INPUT_CLS}>
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Current Skill Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')}
              className={INPUT_CLS}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Daily Hours</label>
              <input
                type="number"
                min={1}
                max={8}
                value={dailyHours}
                onChange={(e) => setDailyHours(Math.max(1, Math.min(8, Number(e.target.value) || 2)))}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as VideoLanguage)}
                className={INPUT_CLS}
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Telugu">Telugu</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Target Completion Date</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className={INPUT_CLS}
            />
          </div>
          <button type="submit" className={`${BTN_PRIMARY} w-full`}>
            <Rocket className="h-4 w-4" />
            Generate Study Plan
          </button>
          {plan && (
            <button type="button" onClick={() => savePlan(null)} className={`${BTN_SECONDARY} w-full`}>
              Clear Saved Plan
            </button>
          )}
        </form>

        <div className="lg:col-span-8 space-y-5">
          {!plan ? (
            <div className={`${CARD_CLS} flex min-h-[340px] flex-col items-center justify-center text-center`}>
              <CalendarDays className="h-12 w-12 text-cyan-400/70" />
              <h2 className="mt-4 text-lg font-semibold text-white">No Study Plan Active</h2>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                Choose your target career, daily hours, and preferred learning language to build a structured execution
                timeline.
              </p>
            </div>
          ) : (
            <>
              <div className={CARD_CLS}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-cyan-300">Active Weekly Report</p>
                    <h2 className="mt-1 text-xl font-bold text-white">
                      {plan.careerTitle} · {plan.level}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {plan.dailyHours} hrs/day · {plan.language} · Target: {plan.targetDate}
                    </p>
                  </div>
                  <div className="flex gap-4 text-center">
                    <div>
                      <p className="text-xl font-bold text-emerald-300">{stats.pct}%</p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">Complete</p>
                    </div>
                    <div>
                      <p className="text-xl font-bold text-cyan-300">{stats.hoursDone}h</p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">Logged</p>
                    </div>
                    <div>
                      <p className="text-xl font-bold text-amber-300">{stats.missed}</p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">Missed</p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${stats.pct}%` }}
                  />
                </div>
                <p className="mt-3 text-xs text-slate-300">
                  Reminder: Consistent {plan.dailyHours}-hour sessions beat marathon cramming. Watch matching tutorials in{' '}
                  <button
                    type="button"
                    onClick={() => navigate(`/academy?lang=${encodeURIComponent(plan.language)}`)}
                    className="text-cyan-300 hover:underline"
                  >
                    YouTube Learning Academy
                  </button>
                  .
                </p>
              </div>

              {weeks.map(([weekNum, items]) => (
                <div key={weekNum} className={`${CARD_CLS} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Week {weekNum} Goals</h3>
                    <span className="text-xs text-slate-400">
                      {items.filter((i) => i.status === 'done').length}/{items.length} done
                    </span>
                  </div>
                  <div className="space-y-2">
                    {items.map((task) => (
                      <div
                        key={task.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                          task.status === 'done'
                            ? 'border-emerald-400/25 bg-emerald-500/10'
                            : task.status === 'missed'
                            ? 'border-amber-400/30 bg-amber-500/10'
                            : 'border-white/10 bg-[#0b0e1a]/70'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={task.status === 'done'}
                            onChange={(e) => setTaskStatus(task.id, e.target.checked ? 'done' : 'todo')}
                            className="h-4 w-4 rounded accent-emerald-500"
                          />
                          <div className="min-w-0">
                            <p
                              className={`truncate font-medium ${
                                task.status === 'done' ? 'line-through text-slate-400' : 'text-slate-100'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Day {task.day} ({task.dateLabel}) · {task.focusHours} hrs
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTaskStatus(task.id, task.status === 'missed' ? 'todo' : 'missed')}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                            task.status === 'missed'
                              ? 'border-amber-400/40 bg-amber-500/20 text-amber-200'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {task.status === 'missed' ? 'Missed (Undo)' : 'Mark Missed'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. REAL OPPORTUNITY MATCHER (/opportunities) — Official Portals Only
// ============================================================================
interface OfficialPortal {
  id: string;
  organization: string;
  portalTitle: string;
  sector: 'Government' | 'Private Tech' | 'Core Engineering';
  opportunityTypes: string;
  location: string;
  eligibility: string;
  skills: string[];
  officialUrl: string;
  sourceLabel: string;
}

const VERIFIED_PORTALS: OfficialPortal[] = [
  {
    id: 'ncs',
    organization: 'National Career Service (Govt. of India)',
    portalTitle: 'Official NCS Job & Internship Portal',
    sector: 'Government',
    opportunityTypes: 'Government Jobs, Apprenticeships & Private Drives',
    location: 'Pan-India',
    eligibility: 'Students, Graduates & Experienced Engineers',
    skills: ['Engineering', 'Software', 'Data', 'Management', 'Electrical', 'Civil', 'Mechanical'],
    officialUrl: 'https://www.ncs.gov.in/',
    sourceLabel: 'Ministry of Labour & Employment',
  },
  {
    id: 'isro',
    organization: 'ISRO',
    portalTitle: 'ISRO Careers & Scientist/Engineer Recruitment',
    sector: 'Government',
    opportunityTypes: 'Official Scientist/Engineer Notices & Internships',
    location: 'Bengaluru, Thiruvananthapuram, Sriharikota & Pan-India',
    eligibility: 'B.E./B.Tech in CS, ECE, ME, EE, Civil, Aerospace',
    skills: ['C', 'C++', 'Python', 'Embedded', 'VLSI', 'Aerospace', 'Mechanical', 'Electrical', 'Signal Processing'],
    officialUrl: 'https://www.isro.gov.in/Careers.html',
    sourceLabel: 'Official ISRO Portal',
  },
  {
    id: 'drdo',
    organization: 'DRDO',
    portalTitle: 'DRDO Careers & RAC Recruitment',
    sector: 'Government',
    opportunityTypes: 'Scientist B, Apprenticeships & Research Fellowships',
    location: 'Pan-India DRDO Labs',
    eligibility: 'Engineering Graduates & GATE-qualified candidates',
    skills: ['Cybersecurity', 'Embedded', 'Radar', 'Mechanical', 'Electrical', 'Python', 'C++', 'AI', 'Aerospace'],
    officialUrl: 'https://www.drdo.gov.in/drdo/careers',
    sourceLabel: 'Official DRDO Portal',
  },
  {
    id: 'google',
    organization: 'Google',
    portalTitle: 'Google Careers & Student Internships',
    sector: 'Private Tech',
    opportunityTypes: 'Software, AI/ML, Cloud, Data & Student Internships',
    location: 'Bengaluru, Hyderabad, Gurugram, Global',
    eligibility: 'Refer to individual role listings on official portal',
    skills: ['Python', 'Java', 'C++', 'Algorithms', 'Machine Learning', 'Cloud', 'Kubernetes', 'TypeScript', 'SQL'],
    officialUrl: 'https://www.google.com/about/careers/applications/',
    sourceLabel: 'Official Google Careers',
  },
  {
    id: 'microsoft',
    organization: 'Microsoft',
    portalTitle: 'Microsoft Careers & University Hiring',
    sector: 'Private Tech',
    opportunityTypes: 'Engineering, Azure Cloud, Security & Internships',
    location: 'Hyderabad, Bengaluru, Noida, Global',
    eligibility: 'Refer to individual role listings on official portal',
    skills: ['C#', 'TypeScript', 'React', 'Python', 'Azure', 'Distributed Systems', 'SQL', 'Cybersecurity', 'AI'],
    officialUrl: 'https://careers.microsoft.com/',
    sourceLabel: 'Official Microsoft Careers',
  },
  {
    id: 'nvidia',
    organization: 'NVIDIA',
    portalTitle: 'NVIDIA Careers — AI, GPU & Silicon',
    sector: 'Private Tech',
    opportunityTypes: 'AI Engineering, CUDA, VLSI & Hardware Roles',
    location: 'Bengaluru, Pune, Hyderabad, Global',
    eligibility: 'Refer to individual role listings on official portal',
    skills: ['C++', 'Python', 'PyTorch', 'CUDA', 'VLSI', 'Verilog', 'Semiconductor', 'Linux', 'Deep Learning'],
    officialUrl: 'https://www.nvidia.com/en-us/about-nvidia/careers/',
    sourceLabel: 'Official NVIDIA Careers',
  },
  {
    id: 'qualcomm',
    organization: 'Qualcomm',
    portalTitle: 'Qualcomm Careers — Embedded & Chipset',
    sector: 'Core Engineering',
    opportunityTypes: 'VLSI, Embedded Systems, Wireless & Firmware',
    location: 'Hyderabad, Bengaluru, Chennai, Noida',
    eligibility: 'ECE, CSE, EE graduates & experienced engineers',
    skills: ['C', 'C++', 'Embedded', 'VLSI', 'Verilog', 'FPGA', 'RTOS', 'Python', 'Linux'],
    officialUrl: 'https://www.qualcomm.com/company/careers',
    sourceLabel: 'Official Qualcomm Careers',
  },
  {
    id: 'siemens',
    organization: 'Siemens',
    portalTitle: 'Siemens Careers — Automation & Energy',
    sector: 'Core Engineering',
    opportunityTypes: 'Industrial Automation, Electrical, Software & Graduate Roles',
    location: 'Bengaluru, Pune, Mumbai, Chennai, Noida',
    eligibility: 'ME, EE, ECE, CSE, IT graduates',
    skills: ['PLC', 'Automation', 'Electrical', 'CAD', 'Embedded', 'Python', 'Cloud', 'Power Systems', 'IoT'],
    officialUrl: 'https://www.siemens.com/global/en/company/jobs.html',
    sourceLabel: 'Official Siemens Jobs',
  },
  {
    id: 'lt',
    organization: 'Larsen & Toubro (L&T)',
    portalTitle: 'L&T Careers — Infrastructure & EPC',
    sector: 'Core Engineering',
    opportunityTypes: 'Civil, Mechanical, Electrical, Defence & IT Engineering',
    location: 'Mumbai, Chennai, Hyderabad, Vadodara & Pan-India',
    eligibility: 'Civil, ME, EE, ECE, CSE graduates',
    skills: ['Civil', 'Structural', 'AutoCAD', 'BIM', 'Mechanical', 'Electrical', 'Project Management', 'Solar'],
    officialUrl: 'https://www.larsentoubro.com/corporate/careers/',
    sourceLabel: 'Official L&T Careers',
  },
  {
    id: 'tcs',
    organization: 'TCS',
    portalTitle: 'TCS Careers & NextStep Portal',
    sector: 'Private Tech',
    opportunityTypes: 'IT Services, Cloud, Data, Consulting & Fresher Hiring',
    location: 'Pan-India & Global',
    eligibility: 'B.E./B.Tech, MCA, M.Sc & Experienced Professionals',
    skills: ['Java', 'Python', 'SQL', 'React', 'Cloud', 'DevOps', 'Testing', 'Data Analytics', 'Cybersecurity'],
    officialUrl: 'https://www.tcs.com/careers',
    sourceLabel: 'Official TCS Careers',
  },
  {
    id: 'ntpc',
    organization: 'NTPC Limited',
    portalTitle: 'NTPC Careers (PSU Power Sector)',
    sector: 'Government',
    opportunityTypes: 'Executive Trainee & Experienced PSU Recruitment',
    location: 'Pan-India Power Plants & Offices',
    eligibility: 'EE, ME, Civil, Electronics & GATE where notified',
    skills: ['Electrical', 'Power Systems', 'Mechanical', 'Civil', 'Renewable Energy', 'Thermal', 'Instrumentation'],
    officialUrl: 'https://careers.ntpc.co.in/',
    sourceLabel: 'Official NTPC Recruitment',
  },
  {
    id: 'bhel',
    organization: 'BHEL',
    portalTitle: 'BHEL Careers — Heavy Electricals PSU',
    sector: 'Government',
    opportunityTypes: 'Engineer Trainee & Technical Apprenticeships',
    location: 'Pan-India Manufacturing Units',
    eligibility: 'ME, EE, Civil, Electronics graduates',
    skills: ['Electrical', 'Mechanical', 'Power Electronics', 'Manufacturing', 'CAD', 'Civil', 'Automation'],
    officialUrl: 'https://careers.bhel.in/',
    sourceLabel: 'Official BHEL Recruitment',
  },
];

export function OpportunityMatcherPage() {
  const [skillsInput, setSkillsInput] = useState('Python, SQL, React, Cloud');
  const [sectorFilter, setSectorFilter] = useState<'All' | OfficialPortal['sector']>('All');

  const userSkills = useMemo(
    () =>
      skillsInput
        .split(/[,\n]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    [skillsInput]
  );

  const ranked = useMemo(() => {
    return VERIFIED_PORTALS.filter((p) => sectorFilter === 'All' || p.sector === sectorFilter)
      .map((portal) => {
        const matched = portal.skills.filter((ps) =>
          userSkills.some((us) => ps.toLowerCase().includes(us) || us.includes(ps.toLowerCase()))
        );
        const matchPct = portal.skills.length > 0 ? Math.round((matched.length / Math.min(portal.skills.length, 5)) * 100) : 0;
        return { ...portal, matched, matchPct: Math.min(100, matchPct) };
      })
      .sort((a, b) => b.matchPct - a.matchPct);
  }, [sectorFilter, userSkills]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
          DEVLEARN Career Intelligence
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">Real Opportunity Matcher</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Rank verified official recruitment and internship portals against your skills. Zero fabricated job postings,
          invented deadlines, or unverified salary claims.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-3.5 text-xs text-cyan-100">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
        <span>
          <strong>Verified Official Sources Only:</strong> Always check active vacancies, salary bands, eligibility
          rules, and application deadlines directly on each organization&apos;s official career website linked below.
        </span>
      </div>

      <div className={`${CARD_CLS} grid gap-4 md:grid-cols-12 md:items-end`}>
        <div className="md:col-span-8">
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Your Skills (comma separated to rank official portals)
          </label>
          <input
            type="text"
            value={skillsInput}
            onChange={(e) => setSkillsInput(e.target.value)}
            placeholder="e.g., Python, VLSI, AutoCAD, Electrical, Java, Cloud"
            className={INPUT_CLS}
          />
        </div>
        <div className="md:col-span-4">
          <label className="mb-1.5 block text-xs font-medium text-slate-300">Sector Filter</label>
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value as 'All' | OfficialPortal['sector'])}
            className={INPUT_CLS}
          >
            <option value="All">All Verified Sectors</option>
            <option value="Government">Government / PSU</option>
            <option value="Private Tech">Private Tech</option>
            <option value="Core Engineering">Core Engineering</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {ranked.map((portal) => (
          <div key={portal.id} className={`${CARD_CLS} flex flex-col justify-between gap-4`}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                    {portal.sector}
                  </span>
                  <h2 className="mt-1.5 text-lg font-bold text-white">{portal.organization}</h2>
                  <p className="text-xs text-violet-300">{portal.portalTitle}</p>
                </div>
                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-center">
                  <p className="text-sm font-bold text-emerald-300">{portal.matchPct}%</p>
                  <p className="text-[10px] uppercase text-emerald-200/80">Fit</p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300">
                <p>
                  <span className="text-slate-400">Tracks:</span> {portal.opportunityTypes}
                </p>
                <p>
                  <span className="text-slate-400">Location:</span> {portal.location}
                </p>
                <p>
                  <span className="text-slate-400">Eligibility:</span> {portal.eligibility}
                </p>
                <p>
                  <span className="text-slate-400">Salary / Deadlines:</span> Published per active notification on
                  official site
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {portal.skills.map((s) => {
                  const isMatch = portal.matched.includes(s);
                  return (
                    <span
                      key={s}
                      className={`rounded-md border px-2 py-0.5 text-[11px] ${
                        isMatch
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      {s}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <span className="text-[11px] text-slate-400">Source: {portal.sourceLabel}</span>
              <a
                href={portal.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={BTN_PRIMARY}
              >
                Open Official Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 5. DEVLEARN CAREER PASSPORT (/passport & /passport/:handle)
// ============================================================================
interface PassportProject {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  githubUrl: string;
  liveUrl: string;
  verificationStatus: 'self_submitted' | 'ai_assisted' | 'verified';
}

interface PassportPrivacy {
  isPublic: boolean;
  showGoals: boolean;
  showSkills: boolean;
  showProjects: boolean;
  showCertificates: boolean;
  showResume: boolean;
}

interface PublicPassportView {
  handle: string;
  fullName: string;
  headline: string;
  githubUrl: string;
  linkedinUrl: string;
  careerGoals: string;
  demonstratedSkills: string[];
  projects: PassportProject[];
  resumeSummary: string;
  achievements: string[];
  certificates: Array<{
    certificateNumber: string;
    courseName: string;
    certificateType: string;
    completionDate: string;
  }>;
  updatedAt: string;
}

export function CareerPassportPage({ handleParam }: { handleParam?: string }) {
  const { user, profile, getIdToken, navigate, showToast } = useApp();
  const [mode, setMode] = useState<'edit' | 'view'>(handleParam ? 'view' : 'edit');
  const [handle, setHandle] = useState(
    handleParam || (profile?.displayName || user?.displayName || 'student-dev').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)
  );
  const [fullName, setFullName] = useState(profile?.displayName || user?.displayName || '');
  const [headline, setHeadline] = useState('Aspiring Software & AI Engineer');
  const [careerGoals, setCareerGoals] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [resumeSummary, setResumeSummary] = useState('');
  const [skillsText, setSkillsText] = useState('Python, SQL, React, Git');
  const [achievementsText, setAchievementsText] = useState('');
  const [projects, setProjects] = useState<PassportProject[]>([]);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projGithub, setProjGithub] = useState('');
  const [privacy, setPrivacy] = useState<PassportPrivacy>({
    isPublic: true,
    showGoals: true,
    showSkills: true,
    showProjects: true,
    showCertificates: true,
    showResume: true,
  });

  const [saving, setSaving] = useState(false);
  const [savedHandle, setSavedHandle] = useState<string>('');
  const [publicData, setPublicData] = useState<PublicPassportView | null>(null);
  const [viewError, setViewError] = useState('');
  const [loadingView, setLoadingView] = useState(false);

  const loadPublicPassport = useCallback(async (targetHandle: string) => {
    setLoadingView(true);
    setViewError('');
    try {
      const res = await fetch(`/api/passports/${encodeURIComponent(targetHandle.toLowerCase())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Passport not found or private.');
      setPublicData(data.passport as PublicPassportView);
    } catch (err) {
      setPublicData(null);
      setViewError(err instanceof Error ? err.message : 'Unable to load passport.');
    } finally {
      setLoadingView(false);
    }
  }, []);

  useEffect(() => {
    if (handleParam) {
      setMode('view');
      void loadPublicPassport(handleParam);
    }
  }, [handleParam, loadPublicPassport]);

  const addProject = () => {
    if (!projTitle.trim()) return;
    setProjects((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}`,
        title: projTitle.trim(),
        description: projDesc.trim(),
        techStack: projStack.split(',').map((s) => s.trim()).filter(Boolean),
        githubUrl: projGithub.trim(),
        liveUrl: '',
        verificationStatus: 'self_submitted',
      },
    ]);
    setProjTitle('');
    setProjDesc('');
    setProjStack('');
    setProjGithub('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = await getIdToken();
      const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      const res = await devlearnFetch('/api/passports', {
        method: 'POST',
        idToken: token,
        studentName: fullName || profile?.displayName,
        body: JSON.stringify({
          handle: cleanHandle,
          fullName: fullName.trim() || 'Student',
          headline: headline.trim(),
          careerGoals: careerGoals.trim(),
          githubUrl: githubUrl.trim(),
          linkedinUrl: linkedinUrl.trim(),
          resumeSummary: resumeSummary.trim(),
          demonstratedSkills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
          projects,
          achievements: achievementsText.split('\n').map((s) => s.trim()).filter(Boolean),
          privacy,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save passport.');
      setHandle(cleanHandle);
      setSavedHandle(cleanHandle);
      showToast('Career Passport saved!', 'success');
      if (privacy.isPublic) {
        await loadPublicPassport(cleanHandle);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const copyShareUrl = () => {
    const h = handleParam || savedHandle || handle;
    const url = `${window.location.origin}/#/passport/${h}`;
    navigator.clipboard?.writeText(url).catch(() => null);
    showToast('Public Career Passport URL copied!', 'success');
  };

  if (mode === 'view') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={() => { setMode('edit'); navigate('/passport'); }} className={BTN_SECONDARY}>
            ← Back to Passport Editor
          </button>
          {publicData && (
            <button onClick={copyShareUrl} className={BTN_PRIMARY}>
              <Copy className="h-4 w-4" />
              Copy Shareable Link
            </button>
          )}
        </div>

        {loadingView ? (
          <div className={`${CARD_CLS} py-16 text-center text-sm text-slate-300`}>Loading Career Passport...</div>
        ) : viewError || !publicData ? (
          <div className={`${CARD_CLS} py-12 text-center space-y-3`}>
            <Lock className="mx-auto h-10 w-10 text-amber-300" />
            <h2 className="text-lg font-semibold text-white">Passport Unavailable</h2>
            <p className="text-sm text-slate-400">{viewError || 'This profile does not exist or is set to private.'}</p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className={`${CARD_CLS} space-y-3`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 text-[11px] font-medium text-violet-200">
                    <UserCheck className="h-3.5 w-3.5" />
                    DEVLEARN Career Passport
                  </span>
                  <h1 className="mt-2 text-3xl font-bold text-white">{publicData.fullName}</h1>
                  <p className="text-sm text-violet-200">{publicData.headline}</p>
                  <p className="mt-1 font-mono text-xs text-slate-400">@{publicData.handle}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {publicData.githubUrl && (
                    <a href={publicData.githubUrl} target="_blank" rel="noopener noreferrer" className={BTN_SECONDARY}>
                      GitHub <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {publicData.linkedinUrl && (
                    <a href={publicData.linkedinUrl} target="_blank" rel="noopener noreferrer" className={BTN_SECONDARY}>
                      LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
              {publicData.careerGoals && (
                <div className="border-t border-white/10 pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Career Goals</p>
                  <p className="mt-1 text-sm text-slate-200">{publicData.careerGoals}</p>
                </div>
              )}
            </div>

            {publicData.demonstratedSkills.length > 0 && (
              <div className={CARD_CLS}>
                <h2 className="text-sm font-semibold text-white">Listed Skills (Self-Reported Unless Certified Below)</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {publicData.demonstratedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-200"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {publicData.certificates.length > 0 && (
              <div className={CARD_CLS}>
                <div className="flex items-center gap-2 text-emerald-300">
                  <Award className="h-4 w-4" />
                  <h2 className="text-sm font-semibold">Verified DEVLEARN Certificates</h2>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {publicData.certificates.map((cert) => (
                    <button
                      key={cert.certificateNumber}
                      type="button"
                      onClick={() => navigate(`/verify-certificate/${encodeURIComponent(cert.certificateNumber)}`)}
                      className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3.5 text-left transition hover:border-emerald-400/50"
                    >
                      <p className="text-sm font-semibold text-white">{cert.courseName}</p>
                      <p className="mt-0.5 text-[11px] text-emerald-200">
                        {cert.certificateType.replace('_', ' ').toUpperCase()} · {cert.completionDate}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-slate-300">{cert.certificateNumber} → Verify</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {publicData.projects.length > 0 && (
              <div className={CARD_CLS}>
                <h2 className="text-sm font-semibold text-white">Practical Projects</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {publicData.projects.map((p) => (
                    <div key={p.id} className="rounded-xl border border-white/10 bg-[#0b0e1a]/70 p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-white">{p.title}</h3>
                        <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300">
                          {p.verificationStatus.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{p.description}</p>
                      <div className="flex flex-wrap gap-1">
                        {p.techStack.map((t) => (
                          <span key={t} className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                            {t}
                          </span>
                        ))}
                      </div>
                      {p.githubUrl && (
                        <a
                          href={p.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-violet-300 hover:underline"
                        >
                          View Repository <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {publicData.resumeSummary && (
              <div className={CARD_CLS}>
                <div className="flex items-center gap-2 text-violet-300">
                  <FileText className="h-4 w-4" />
                  <h2 className="text-sm font-semibold">Resume Summary</h2>
                </div>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-200">
                  {publicData.resumeSummary}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-fuchsia-300">
            DEVLEARN Career Intelligence
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">DEVLEARN Career Passport</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Create a shareable professional profile linking your goals, projects, resume summary, and verified DEVLEARN
            certificates with granular privacy toggles.
          </p>
        </div>
        {(savedHandle || handle) && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const target = (savedHandle || handle).trim().toLowerCase();
                setMode('view');
                void loadPublicPassport(target);
              }}
              className={BTN_SECONDARY}
            >
              <Globe className="h-4 w-4 text-cyan-300" />
              Preview Public Profile
            </button>
            {savedHandle && (
              <button type="button" onClick={copyShareUrl} className={BTN_PRIMARY}>
                <Copy className="h-4 w-4" />
                Copy Link
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-5">
          <div className={`${CARD_CLS} space-y-4`}>
            <h2 className="text-base font-semibold text-white">Profile Identity</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Unique Public Handle</label>
                <input
                  type="text"
                  required
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="your-name-2026"
                  className={INPUT_CLS}
                />
                <p className="mt-1 text-[11px] text-slate-400">URL: /#/passport/{handle.toLowerCase()}</p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your Name"
                  className={INPUT_CLS}
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Professional Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Career Goals</label>
              <textarea
                rows={2}
                value={careerGoals}
                onChange={(e) => setCareerGoals(e.target.value)}
                placeholder="Roles, industries, and impact you are preparing for..."
                className={INPUT_CLS}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">GitHub URL</label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">LinkedIn URL</label>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className={INPUT_CLS}
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Skills (comma separated)</label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Resume Summary</label>
              <textarea
                rows={3}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                placeholder="Short recruiter-ready overview of your strengths, projects, and education..."
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Achievements (one per line)</label>
              <textarea
                rows={2}
                value={achievementsText}
                onChange={(e) => setAchievementsText(e.target.value)}
                placeholder="Finalist at National Hackathon 2026"
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className={`${CARD_CLS} space-y-4`}>
            <h2 className="text-base font-semibold text-white">Showcase Projects</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="Project title"
                className={INPUT_CLS}
              />
              <input
                type="text"
                value={projStack}
                onChange={(e) => setProjStack(e.target.value)}
                placeholder="Tech stack (comma separated)"
                className={INPUT_CLS}
              />
              <input
                type="text"
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Short description"
                className={INPUT_CLS}
              />
              <input
                type="url"
                value={projGithub}
                onChange={(e) => setProjGithub(e.target.value)}
                placeholder="GitHub repository URL"
                className={INPUT_CLS}
              />
            </div>
            <button type="button" onClick={addProject} className={BTN_SECONDARY}>
              <Plus className="h-4 w-4" />
              Add Project
            </button>

            {projects.length > 0 && (
              <div className="space-y-2 pt-2">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b0e1a]/70 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{p.title}</p>
                      <p className="text-slate-400">{p.techStack.join(', ')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProjects((prev) => prev.filter((item) => item.id !== p.id))}
                      className="text-rose-300 hover:text-rose-200"
                      aria-label="Remove project"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className={`${CARD_CLS} space-y-4`}>
            <div className="flex items-center gap-2">
              {privacy.isPublic ? (
                <Eye className="h-4 w-4 text-emerald-300" />
              ) : (
                <EyeOff className="h-4 w-4 text-amber-300" />
              )}
              <h2 className="text-base font-semibold text-white">Privacy Controls</h2>
            </div>

            {(
              [
                ['isPublic', 'Enable Public Shareable Profile'],
                ['showGoals', 'Show Career Goals'],
                ['showSkills', 'Show Listed Skills'],
                ['showProjects', 'Show Projects'],
                ['showCertificates', 'Show Valid DEVLEARN Certificates'],
                ['showResume', 'Show Resume Summary'],
              ] as Array<[keyof PassportPrivacy, string]>
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-slate-200"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={privacy[key]}
                  onChange={(e) => setPrivacy((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="h-4 w-4 rounded accent-violet-500"
                />
              </label>
            ))}

            <button type="submit" disabled={saving} className={`${BTN_PRIMARY} w-full`}>
              <Briefcase className="h-4 w-4" />
              {saving ? 'Saving Passport...' : 'Save Career Passport'}
            </button>

            <p className="text-[11px] leading-relaxed text-slate-400">
              Valid certificates earned in the DEVLEARN Assessment Center automatically attach to your passport when
              &ldquo;Show Valid DEVLEARN Certificates&rdquo; is enabled.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
