import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  FileText,
  Flame,
  GitBranch,
  Layers,
  Play,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devlearnFetch } from '../lib/studentClient';
import {
  DSA_CURRICULUM,
  DSA_TOTAL_TARGET_PROBLEMS,
  type DsaDifficultyTier,
  type DsaTopicDef,
  type DsaVisualizerFamily,
} from '../data/dsaCurriculum';
import { DSA_PROBLEMS } from '../data/dsaProblemBank';
import { DsaVisualizersLab, type VisualizerId } from '../components/dsa/DsaVisualizersLab';
import { DsaMethodsExplorer } from '../components/dsa/DsaMethodsExplorer';
import { DsaBigOTab, DsaPatternsTab, DsaQuizAndPlansTab } from '../components/dsa/DsaReferenceTabs';
import { DsaSerpentineRoadmap } from '../components/dsa/DsaSerpentineRoadmap';
import { DsaPdfLibrary } from '../components/dsa/DsaPdfLibrary';

interface DsaOverviewResponse {
  totalModules: number;
  totalTargetProblems: number;
  curatedInteractiveProblems?: number;
  completionPct: number;
  progress: {
    completedTopics: string[];
    inProgressTopics: string[];
    lastTopicSlug: string | null;
    practiceMinutes: number;
    streakDays: number;
    solvedEasy: number;
    solvedMedium: number;
    solvedHard: number;
    solvedSlugs?: string[];
    bestQuizScore?: number;
    bookmarkedSlugs: string[];
    recentSubmissions: Array<{ id: string; title: string; status: string; difficulty: string; at: string }>;
  };
  recommendedNextTopic: { slug: string; title: string; moduleNumber: number };
  weakTopics: Array<{ slug: string; title: string }>;
  dailyChallenge: { title: string; topicSlug: string; difficulty: string; status: string };
  weeklyChallenge: { title: string; topicSlug: string; difficulty: string; status: string };
}

type UniverseTab = 'overview' | 'visualizers' | 'practice' | 'pdf_library' | 'patterns' | 'cheatsheet' | 'quizzes';

const TIER_COLORS: Record<DsaDifficultyTier, string> = {
  Beginner: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  Intermediate: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
  Advanced: 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200',
  Competitive: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
};

function mapFamilyToVisualizer(family: DsaVisualizerFamily): VisualizerId {
  switch (family) {
    case 'sorting':
      return 'sorting';
    case 'binary_search':
      return 'binary_search';
    case 'two_pointers':
    case 'sliding_window':
    case 'prefix_sum':
    case 'array':
    case 'string':
    case 'hash':
    case 'math_bits':
    case 'matrix':
      return 'window_pointers';
    case 'linked_list':
      return 'linked_list';
    case 'stack_queue':
      return 'stack_queue';
    case 'tree':
    case 'heap':
      return 'bst_heap';
    case 'graph':
      return 'graph';
    default:
      return 'dp_trie';
  }
}

export function DsaUniversePage() {
  const { user, profile, getIdToken, showToast, navigate } = useApp();
  const [data, setData] = useState<DsaOverviewResponse | null>(null);
  const [tab, setTab] = useState<UniverseTab>('overview');
  const [tierFilter, setTierFilter] = useState<'All' | DsaDifficultyTier>('All');
  const [selectedSlug, setSelectedSlug] = useState<string>('arrays');
  const [practiceModule, setPracticeModule] = useState<string>('All');
  const [initialViz, setInitialViz] = useState<VisualizerId>('sorting');
  const [busySlug, setBusySlug] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/dsa/overview', {
        idToken: token,
        studentName: profile?.displayName || user?.displayName || 'Student',
      });
      if (res.ok) setData((await res.json()) as DsaOverviewResponse);
    } catch {
      // keep browsable offline
    }
  }, [getIdToken, profile?.displayName, user?.displayName]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const completedSet = useMemo(() => new Set(data?.progress.completedTopics || []), [data]);
  const inProgressSet = useMemo(() => new Set(data?.progress.inProgressTopics || []), [data]);
  const solvedSet = useMemo(() => new Set(data?.progress.solvedSlugs || []), [data]);
  const bookmarkedSet = useMemo(() => new Set(data?.progress.bookmarkedSlugs || []), [data]);

  const topicMap = useMemo(() => new Map(DSA_CURRICULUM.map((t) => [t.slug, t])), []);
  const selectedTopic: DsaTopicDef = topicMap.get(selectedSlug) || DSA_CURRICULUM[0];

  const missingPrereqs = useMemo(
    () => selectedTopic.prerequisites.filter((slug) => !completedSet.has(slug)),
    [selectedTopic, completedSet]
  );

  const unlocksNext = useMemo(
    () => DSA_CURRICULUM.filter((t) => t.prerequisites.includes(selectedTopic.slug)),
    [selectedTopic]
  );

  const filteredModules = useMemo(
    () => DSA_CURRICULUM.filter((t) => tierFilter === 'All' || t.tier === tierFilter),
    [tierFilter]
  );

  const updateProgress = async (topicSlug: string, action: 'start' | 'toggle_complete') => {
    setBusySlug(topicSlug);
    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/dsa/progress', {
        method: 'POST',
        idToken: token,
        body: JSON.stringify({ topicSlug, action }),
      });
      if (res.ok) {
        await loadOverview();
        showToast(action === 'toggle_complete' ? 'Topic progress updated.' : 'Topic marked in progress.', 'success');
      }
    } finally {
      setBusySlug(null);
    }
  };

  const handleToggleBookmark = async (problemSlug: string) => {
    const token = await getIdToken();
    const res = await devlearnFetch('/api/dsa/problem-action', {
      method: 'POST',
      idToken: token,
      body: JSON.stringify({ problemSlug, action: 'toggle_bookmark' }),
    });
    if (res.ok) await loadOverview();
  };

  const handleSaveQuiz = async (score: number, total: number) => {
    const token = await getIdToken();
    const res = await devlearnFetch('/api/dsa/quiz-score', {
      method: 'POST',
      idToken: token,
      body: JSON.stringify({ score, total }),
    });
    if (res.ok) {
      await loadOverview();
      showToast(`Quiz saved: ${score}/${total}`, 'success');
    }
  };

  const p = data?.progress;
  const totalSolved = (p?.solvedEasy || 0) + (p?.solvedMedium || 0) + (p?.solvedHard || 0);

  const tabs: Array<{ id: UniverseTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Animated Roadmap (27)', icon: GitBranch },
    { id: 'visualizers', label: 'Visualizers Lab', icon: Eye },
    { id: 'practice', label: `Methods & Visuals (${DSA_PROBLEMS.length})`, icon: Code2 },
    { id: 'pdf_library', label: 'DSA 600 PDF Library (12)', icon: FileText },
    { id: 'patterns', label: 'Patterns (12)', icon: Layers },
    { id: 'cheatsheet', label: 'Big-O & Web Sources', icon: BookOpen },
    { id: 'quizzes', label: 'Study Plans & Quiz', icon: Trophy },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Hero Header */}
      <div className="rounded-3xl border border-violet-400/35 bg-gradient-to-r from-[#210C4F] via-[#120A33] to-[#081A38] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200">
            <Layers className="w-3 h-3" /> Complete A–Z Suite · 27 Modules · {DSA_PROBLEMS.length} Interactive Problems · {DSA_TOTAL_TARGET_PROBLEMS} Roadmap Target
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            NEXORA DSA Visual Learning Universe
          </h1>
          <p className="text-xs sm:text-sm text-slate-200">
            Understand Every Algorithm. Visualize Every Step. Master Blind 75, NeetCode 150, Striver SDE & CSES.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('visualizers')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-cyan-400 text-slate-950 cursor-pointer inline-flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4" /> Open Visualizers
          </button>
          <button
            type="button"
            onClick={() => setTab('practice')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer inline-flex items-center gap-1.5"
          >
            <Play className="w-4 h-4" /> Explore Methods
          </button>
        </div>
      </div>

      {/* KPI Dashboard Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Kpi label="Completion" value={`${data?.completionPct ?? 0}%`} tone="text-cyan-300" icon={Target} />
        <Kpi label="Modules Done" value={`${completedSet.size} / ${DSA_CURRICULUM.length}`} tone="text-emerald-300" icon={CheckCircle2} />
        <Kpi label="Solved" value={`${totalSolved} / ${DSA_PROBLEMS.length}`} tone="text-white" icon={Trophy} />
        <Kpi label="E / M / H" value={`${p?.solvedEasy || 0} / ${p?.solvedMedium || 0} / ${p?.solvedHard || 0}`} tone="text-fuchsia-300" icon={Sparkles} />
        <Kpi label="Streak" value={`${p?.streakDays || 0} days`} tone="text-amber-300" icon={Flame} />
        <Kpi label="Practice Time" value={`${p?.practiceMinutes || 0}m`} tone="text-violet-200" icon={Clock} />
      </div>

      {/* Unified Tab Bar */}
      <nav className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                active
                  ? 'bg-white text-slate-950 border-white shadow-sm'
                  : 'bg-[#100926] border-violet-400/25 text-slate-200 hover:border-cyan-400/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Tab Content */}
      {tab === 'visualizers' && <DsaVisualizersLab initialViz={initialViz} />}

      {tab === 'practice' && (
        <DsaMethodsExplorer
          key={practiceModule}
          initialModuleFilter={practiceModule}
          bookmarkedSlugs={bookmarkedSet}
          onToggleBookmark={(s) => void handleToggleBookmark(s)}
        />
      )}

      {tab === 'pdf_library' && <DsaPdfLibrary />}

      {tab === 'patterns' && <DsaPatternsTab />}

      {tab === 'cheatsheet' && <DsaBigOTab />}

      {tab === 'quizzes' && (
        <DsaQuizAndPlansTab
          bestQuizScore={p?.bestQuizScore || 0}
          onSaveQuizScore={(s, t) => void handleSaveQuiz(s, t)}
          onJumpToModule={(slug) => {
            setPracticeModule(slug);
            setTab('practice');
          }}
        />
      )}

      {tab === 'overview' && (
        <>
          <DsaSerpentineRoadmap
            selectedSlug={selectedSlug}
            completedSlugs={completedSet}
            onSelectModule={(slug) => setSelectedSlug(slug)}
            onOpenVisualizers={(slug) => {
              if (slug) {
                const t = topicMap.get(slug);
                if (t) setInitialViz(mapFamilyToVisualizer(t.visualizerFamily));
              }
              setTab('visualizers');
            }}
            onOpenPractice={(slug) => {
              setPracticeModule(slug || 'All');
              setTab('practice');
            }}
            onOpenQuizzes={() => setTab('quizzes')}
            onOpenChallenges={() => {
              setPracticeModule('hashing');
              setTab('practice');
            }}
            onOpenInterviews={() => navigate('/interview-studio')}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-8 rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-base font-bold text-white flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-cyan-300" /> Selected Topic Inspector
                </h2>
                <span className="text-[11px] text-slate-400">Click any numbered node in the animated roadmap above</span>
              </div>

              {/* Selected Topic Inspector */}
              <div className="rounded-xl border border-cyan-400/30 bg-[#070416] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-cyan-300">
                      Module {selectedTopic.moduleNumber} · {selectedTopic.targetProblems} Roadmap Target Problems
                    </p>
                    <h3 className="font-headline text-lg font-extrabold text-white">{selectedTopic.title}</h3>
                    <p className="text-xs text-slate-300 mt-0.5">{selectedTopic.summary}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setInitialViz(mapFamilyToVisualizer(selectedTopic.visualizerFamily));
                        setTab('visualizers');
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 cursor-pointer inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Visualize
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPracticeModule(selectedTopic.slug);
                        setTab('practice');
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 cursor-pointer inline-flex items-center gap-1"
                    >
                      <Code2 className="w-3.5 h-3.5" /> Methods
                    </button>
                    <button
                      type="button"
                      disabled={busySlug === selectedTopic.slug}
                      onClick={() => void updateProgress(selectedTopic.slug, 'toggle_complete')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        completedSet.has(selectedTopic.slug)
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                          : 'bg-violet-600 hover:bg-violet-500 border-violet-400 text-white'
                      }`}
                    >
                      {completedSet.has(selectedTopic.slug) ? 'Completed ✓' : 'Mark Completed'}
                    </button>
                  </div>
                </div>

                {missingPrereqs.length > 0 && (
                  <div className="rounded-lg border border-amber-400/40 bg-amber-950/30 px-3 py-2 flex items-start gap-2 text-xs text-amber-100">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      Recommended prerequisites first:{' '}
                      {missingPrereqs.map((s) => topicMap.get(s)?.title || s).join(', ')} (you can still continue freely).
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Core Subtopics</p>
                    <div className="flex flex-wrap gap-1">
                      {selectedTopic.subtopics.map((st) => (
                        <span key={st} className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/10 text-slate-200">
                          {st}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Unlocks Next</p>
                    {unlocksNext.length === 0 ? (
                      <p className="text-slate-400">Capstone topic in the roadmap.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {unlocksNext.map((nt) => (
                          <button
                            key={nt.slug}
                            type="button"
                            onClick={() => setSelectedSlug(nt.slug)}
                            className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 cursor-pointer"
                          >
                            {nt.title} →
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Right Rail */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-amber-400/35 bg-[#12092B]/95 p-4 space-y-2.5">
                <h3 className="font-headline text-sm font-bold text-amber-200">Daily & Weekly Challenges</h3>
                <button
                  type="button"
                  onClick={() => { setPracticeModule('hashing'); setTab('practice'); }}
                  className="w-full text-left rounded-xl bg-black/35 border border-white/10 hover:border-amber-400/50 p-3 text-xs space-y-0.5 cursor-pointer"
                >
                  <p className="text-[10px] uppercase font-bold text-amber-300">Daily · {data?.dailyChallenge.difficulty || 'Easy'}</p>
                  <p className="font-semibold text-white">{data?.dailyChallenge.title || 'Two Sum (Hash Map Lookup)'}</p>
                  <p className="text-[11px] text-emerald-300">Click to launch in Practice IDE →</p>
                </button>
                <button
                  type="button"
                  onClick={() => { setPracticeModule('binary-search'); setTab('practice'); }}
                  className="w-full text-left rounded-xl bg-black/35 border border-white/10 hover:border-cyan-400/50 p-3 text-xs space-y-0.5 cursor-pointer"
                >
                  <p className="text-[10px] uppercase font-bold text-cyan-300">Weekly · {data?.weeklyChallenge.difficulty || 'Medium'}</p>
                  <p className="font-semibold text-white">{data?.weeklyChallenge.title || 'Koko Eating Bananas'}</p>
                  <p className="text-[11px] text-emerald-300">Click to launch in Practice IDE →</p>
                </button>
              </div>

              <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-4 space-y-2.5">
                <h3 className="font-headline text-sm font-bold text-white">Focus, Bookmarks & Submissions</h3>
                <div className="text-xs space-y-1.5">
                  <p className="text-[10px] font-bold uppercase text-fuchsia-300">In Progress</p>
                  {(data?.weakTopics || []).length === 0 ? (
                    <p className="text-slate-400">Start any module or problem to track focus areas.</p>
                  ) : (
                    data!.weakTopics.map((w) => (
                      <button
                        key={w.slug}
                        type="button"
                        onClick={() => setSelectedSlug(w.slug)}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-slate-200 cursor-pointer"
                      >
                        {w.title}
                      </button>
                    ))
                  )}
                </div>
                <div className="pt-2 border-t border-white/10 text-xs flex items-center justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-cyan-300" /> Bookmarked Problems
                  </span>
                  <span className="font-bold text-white">{p?.bookmarkedSlugs.length || 0}</span>
                </div>
                <div className="text-xs flex items-center justify-between text-slate-300">
                  <span>Recent Submissions</span>
                  <span className="font-bold text-white">{p?.recentSubmissions.length || 0}</span>
                </div>
                <div className="text-xs flex items-center justify-between text-slate-300">
                  <span>Best Quiz Score</span>
                  <span className="font-bold text-amber-300">{p?.bestQuizScore || 0} / 12</span>
                </div>
              </div>
            </aside>
          </div>

          {/* 27-Module Grid */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-headline text-lg font-extrabold text-white">
                Complete 27-Module Curriculum ({DSA_TOTAL_TARGET_PROBLEMS} Target Roadmap)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Beginner', 'Intermediate', 'Advanced', 'Competitive'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setTierFilter(tier)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      tierFilter === tier ? 'bg-white text-slate-950 border-white' : 'bg-[#100926] border-white/15 text-slate-300'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredModules.map((t) => {
                const done = completedSet.has(t.slug);
                const active = inProgressSet.has(t.slug);
                const curatedCount = DSA_PROBLEMS.filter((pr) => pr.moduleSlug === t.slug).length;
                return (
                  <article
                    key={t.slug}
                    onClick={() => setSelectedSlug(t.slug)}
                    className={`rounded-2xl border p-4 cursor-pointer transition-all space-y-2 ${
                      selectedSlug === t.slug
                        ? 'border-cyan-400 bg-[#141038]'
                        : done
                        ? 'border-emerald-400/45 bg-[#0B1822]'
                        : 'border-violet-400/20 bg-[#100926]/90 hover:border-violet-400/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-slate-400">MODULE {t.moduleNumber}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${TIER_COLORS[t.tier]}`}>
                        {t.tier}
                      </span>
                    </div>
                    <h3 className="font-headline text-sm font-bold text-white flex items-center justify-between gap-2">
                      <span>{t.title}</span>
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </h3>
                    <p className="text-[11px] text-slate-300 line-clamp-2">{t.summary}</p>
                    <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-white/10">
                      <span className="text-cyan-200 font-semibold">
                        {curatedCount} interactive · {t.targetProblems} target
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInitialViz(mapFamilyToVisualizer(t.visualizerFamily));
                            setTab('visualizers');
                          }}
                          className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-200 font-bold cursor-pointer"
                        >
                          Viz
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPracticeModule(t.slug);
                            setTab('practice');
                          }}
                          className="text-[10px] px-2 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-200 font-bold cursor-pointer"
                        >
                          {done ? 'Review' : active ? 'Continue' : 'Solve'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Kpi({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  tone: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-3.5 space-y-1">
      <Icon className={`w-4 h-4 ${tone}`} />
      <p className={`font-headline text-lg font-extrabold ${tone}`}>{value}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  );
}
