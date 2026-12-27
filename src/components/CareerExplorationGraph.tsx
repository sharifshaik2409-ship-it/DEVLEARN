import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  Check,
  Code2,
  Cpu,
  Database,
  GitBranch,
  Layers,
  LayoutGrid,
  Rocket,
  Server,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

type TrackKey = 'se' | 'ai' | 'pm';

interface GraphBranch {
  label: string;
  careerId: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface GraphTrack {
  id: TrackKey;
  title: string;
  careerId: string;
  accentHex: string;
  glowClass: string;
  borderClass: string;
  textClass: string;
  badgeBg: string;
  hubIcon: React.ComponentType<{ className?: string }>;
  coreSkills: string[];
  branches: GraphBranch[];
}

const TRACKS: GraphTrack[] = [
  {
    id: 'se',
    title: 'Software Engineer',
    careerId: 'software-engineer',
    accentHex: '#22D3EE',
    glowClass: 'glow-cyan',
    borderClass: 'border-cyan-400/50 hover:border-cyan-300',
    textClass: 'text-cyan-300',
    badgeBg: 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200',
    hubIcon: Code2,
    coreSkills: ['Python & DSA', 'JavaScript', 'Git & Systems'],
    branches: [
      { label: 'Frontend Developer', careerId: 'frontend-developer', icon: LayoutGrid },
      { label: 'Backend Developer', careerId: 'backend-developer', icon: Server },
      { label: 'DevOps Engineer', careerId: 'devops-engineer', icon: GitBranch },
      { label: 'Full Stack Developer', careerId: 'full-stack-developer', icon: Layers },
    ],
  },
  {
    id: 'ai',
    title: 'AI Specialist',
    careerId: 'ai-engineer',
    accentHex: '#E879F9',
    glowClass: 'glow-magenta',
    borderClass: 'border-fuchsia-400/50 hover:border-fuchsia-300',
    textClass: 'text-fuchsia-300',
    badgeBg: 'bg-fuchsia-500/15 border-fuchsia-400/50 text-fuchsia-200',
    hubIcon: Brain,
    coreSkills: ['Python & Math', 'ML Models', 'LLMs & RAG'],
    branches: [
      { label: 'Machine Learning', careerId: 'machine-learning-engineer', icon: Cpu },
      { label: 'Data Scientist', careerId: 'data-scientist', icon: Database },
      { label: 'Data Analyst', careerId: 'data-analyst', icon: TrendingUp },
      { label: 'GenAI Engineer', careerId: 'generative-ai-engineer', icon: Sparkles },
    ],
  },
  {
    id: 'pm',
    title: 'Product & Cloud',
    careerId: 'cloud-engineer',
    accentHex: '#F59E0B',
    glowClass: 'glow-amber',
    borderClass: 'border-amber-400/50 hover:border-amber-300',
    textClass: 'text-amber-300',
    badgeBg: 'bg-amber-500/15 border-amber-400/50 text-amber-200',
    hubIcon: Rocket,
    coreSkills: ['Strategy & UX', 'Cloud Architecture', 'Security'],
    branches: [
      { label: 'Cloud Engineer', careerId: 'cloud-engineer', icon: Server },
      { label: 'Cybersecurity', careerId: 'cybersecurity-engineer', icon: Target },
      { label: 'UI/UX Designer', careerId: 'ui-ux-designer', icon: LayoutGrid },
      { label: 'Tech Lead Track', careerId: 'software-engineer', icon: UserCheck },
    ],
  },
];

export function CareerExplorationGraph() {
  const { careers, progressMap, navigate } = useApp();
  const [focusedTrack, setFocusedTrack] = useState<TrackKey | null>(null);

  // Real progress metrics computed from user's roadmap progress
  const metrics = useMemo(() => {
    let begTotal = 0;
    let begDone = 0;
    let intTotal = 0;
    let intDone = 0;
    let advTotal = 0;
    let advDone = 0;

    for (const c of careers) {
      for (const s of c.roadmap) {
        const done = progressMap[s.id]?.status === 'completed';
        if (s.level === 'Beginner') {
          begTotal++;
          if (done) begDone++;
        } else if (s.level === 'Intermediate') {
          intTotal++;
          if (done) intDone++;
        } else {
          advTotal++;
          if (done) advDone++;
        }
      }
    }

    const total = begTotal + intTotal + advTotal;
    const completed = begDone + intDone + advDone;
    const overallPct = total ? Math.round((completed / total) * 100) : 0;

    const seCareer = careers.find((c) => c.id === 'software-engineer');
    const aiCareer = careers.find((c) => c.id === 'ai-engineer');
    const sePct = seCareer?.roadmap.length
      ? Math.round(
          (seCareer.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length /
            seCareer.roadmap.length) *
            100
        )
      : 0;
    const aiPct = aiCareer?.roadmap.length
      ? Math.round(
          (aiCareer.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length /
            aiCareer.roadmap.length) *
            100
        )
      : 0;

    // Show actual completion if started; otherwise show syllabus weight share so bars are informative
    const hasProgress = completed > 0;
    return {
      total,
      completed,
      overallPct,
      hasProgress,
      sePct,
      aiPct,
      bars: [
        {
          label: 'Beginner',
          value: hasProgress
            ? begTotal
              ? Math.round((begDone / begTotal) * 100)
              : 0
            : Math.round((begTotal / Math.max(1, total)) * 100),
          caption: hasProgress ? `${begDone}/${begTotal}` : `${begTotal} topics`,
          gradient: 'from-cyan-400 via-sky-500 to-violet-500',
        },
        {
          label: 'Intermediate',
          value: hasProgress
            ? intTotal
              ? Math.round((intDone / intTotal) * 100)
              : 0
            : Math.round((intTotal / Math.max(1, total)) * 100),
          caption: hasProgress ? `${intDone}/${intTotal}` : `${intTotal} topics`,
          gradient: 'from-indigo-400 via-violet-500 to-fuchsia-500',
        },
        {
          label: 'Advanced',
          value: hasProgress
            ? advTotal
              ? Math.round((advDone / advTotal) * 100)
              : 0
            : Math.round((advTotal / Math.max(1, total)) * 100),
          caption: hasProgress ? `${advDone}/${advTotal}` : `${advTotal} topics`,
          gradient: 'from-emerald-400 via-cyan-400 to-blue-500',
        },
      ],
    };
  }, [careers, progressMap]);

  const careerPct = (careerId: string) => {
    const found = careers.find((c) => c.id === careerId);
    if (!found || found.roadmap.length === 0) return 0;
    const done = found.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
    return Math.round((done / found.roadmap.length) * 100);
  };

  return (
    <section className="space-y-5">
      {/* Main Glowing Exploration Graph Panel (mirrors image_4bf2fe86.png) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative rounded-2xl border border-cyan-400/35 dark:border-cyan-400/35 bg-[#090D1F]/95 text-white overflow-hidden shadow-[0_0_50px_-16px_rgba(34,211,238,0.35),0_0_60px_-24px_rgba(168,85,247,0.45)]"
      >
        {/* Top Graph Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#0D1229]/90">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-600 flex items-center justify-center shadow-[0_0_18px_rgba(34,211,238,0.55)]">
              <Sparkles className="w-4 h-4 text-white" />
            </span>
            <h2 className="font-display text-sm sm:text-base font-bold tracking-wide">
              Career Exploration & AI Roadmap Graph
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFocusedTrack(focusedTrack === t.id ? null : t.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                  focusedTrack === t.id
                    ? t.badgeBg
                    : 'border-white/15 text-slate-300 hover:border-white/35'
                }`}
              >
                {t.title}
              </button>
            ))}
            <span className="text-xs font-mono text-cyan-300 tabular-nums ml-2">
              {metrics.overallPct}% ready
            </span>
          </div>
        </div>

        {/* Interactive Node-Link Canvas */}
        <div className="relative cosmic-grid p-5 sm:p-7">
          {/* Animated Ambient Orbs */}
          <div
            className="pointer-events-none absolute -top-20 left-1/4 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 right-1/4 w-80 h-80 rounded-full bg-fuchsia-600/15 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Center Hub Title Node */}
            <div className="lg:col-span-3 flex flex-col items-center lg:items-start gap-3">
              <motion.div
                whileHover={{ scale: 1.03 }}
                className="w-full p-5 rounded-xl bg-[#101633]/95 border border-violet-400/50 glow-violet text-center lg:text-left"
              >
                <p className="font-mono text-[10px] tracking-widest uppercase text-cyan-300">
                  Interactive Map
                </p>
                <h3 className="font-display text-xl font-bold leading-snug mt-1 text-white">
                  Choose Your Path
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Click any glowing node to open its full roadmap, courses, and interview track.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/roadmaps')}
                  className="mt-4 w-full py-2 px-3 rounded-lg text-xs font-semibold explore-cta text-white hover:opacity-95 transition-opacity cursor-pointer"
                >
                  Open Full Roadmap →
                </button>
              </motion.div>
            </div>

            {/* Animated SVG Flowing Energy Connectors (visible on lg+) */}
            <svg
              className="hidden lg:block absolute left-[24%] top-0 w-[10%] h-full pointer-events-none"
              viewBox="0 0 120 420"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M 0 210 C 60 210, 50 70, 120 70"
                fill="none"
                stroke="#22D3EE"
                strokeWidth="2.5"
                strokeOpacity="0.45"
              />
              <path
                d="M 0 210 C 60 210, 50 70, 120 70"
                fill="none"
                stroke="#67E8F9"
                strokeWidth="2.5"
                strokeDasharray="10 14"
                className="animate-flow-dash"
              />
              <path
                d="M 0 210 L 120 210"
                fill="none"
                stroke="#E879F9"
                strokeWidth="2.5"
                strokeOpacity="0.45"
              />
              <path
                d="M 0 210 L 120 210"
                fill="none"
                stroke="#F5D0FE"
                strokeWidth="2.5"
                strokeDasharray="10 14"
                className="animate-flow-dash"
              />
              <path
                d="M 0 210 C 60 210, 50 350, 120 350"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeOpacity="0.45"
              />
              <path
                d="M 0 210 C 60 210, 50 350, 120 350"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="2.5"
                strokeDasharray="10 14"
                className="animate-flow-dash"
              />
            </svg>

            {/* Right 3 Branching Role Tracks */}
            <div className="lg:col-span-9 lg:pl-6 space-y-4">
              {TRACKS.map((track, idx) => {
                const HubIcon = track.hubIcon;
                const dimmed = focusedTrack !== null && focusedTrack !== track.id;
                const pct = careerPct(track.careerId);

                return (
                  <motion.div
                    key={track.id}
                    initial={{ opacity: 0, x: 18 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ delay: idx * 0.08, duration: 0.38 }}
                    className={`grid grid-cols-1 md:grid-cols-12 gap-3 items-center transition-opacity duration-200 ${
                      dimmed ? 'opacity-30' : 'opacity-100'
                    }`}
                  >
                    {/* Track Hub Node */}
                    <button
                      type="button"
                      onClick={() => navigate(`/careers/${track.careerId}`)}
                      className={`md:col-span-5 text-left p-4 rounded-xl bg-[#111735]/95 border ${track.borderClass} ${track.glowClass} transition-transform hover:-translate-y-0.5 cursor-pointer flex items-center gap-3.5`}
                    >
                      <span
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/15 bg-white/5"
                        style={{ boxShadow: `0 0 20px -4px ${track.accentHex}` }}
                      >
                        <HubIcon className={`w-5 h-5 ${track.textClass}`} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-sm font-bold text-white truncate">
                            {track.title}
                          </p>
                          <span className={`font-mono text-xs tabular-nums ${track.textClass}`}>
                            {pct}%
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 truncate">
                          {track.coreSkills.join(' · ')}
                        </p>
                      </div>
                    </button>

                    {/* Flowing Connector Line */}
                    <div className="hidden md:flex md:col-span-1 items-center justify-center">
                      <svg className="w-full h-4" viewBox="0 0 48 16" aria-hidden="true">
                        <line
                          x1="0"
                          y1="8"
                          x2="48"
                          y2="8"
                          stroke={track.accentHex}
                          strokeWidth="2"
                          strokeDasharray="5 5"
                          className="animate-flow-dash"
                        />
                      </svg>
                    </div>

                    {/* Branch Target Nodes */}
                    <div className="md:col-span-6 grid grid-cols-2 gap-2">
                      {track.branches.map((branch) => {
                        const BranchIcon = branch.icon;
                        return (
                          <button
                            key={branch.label}
                            type="button"
                            onClick={() => navigate(`/careers/${branch.careerId}`)}
                            className={`text-left px-3 py-2.5 rounded-lg bg-[#141A3B]/90 border ${track.borderClass} hover:bg-[#1A224B] transition-all hover:scale-[1.02] cursor-pointer flex items-center gap-2 min-w-0`}
                          >
                            <BranchIcon className={`w-3.5 h-3.5 shrink-0 ${track.textClass}`} />
                            <span className="text-xs font-medium text-slate-100 truncate">
                              {branch.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bottom 3 Animated Analytics Cards (mirrors image_4bf2fe86.png bottom row) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Skill Analysis Gradient Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="rounded-xl p-5 bg-[#110A2B] border border-cyan-400/25 text-white"
        >
          <p className="text-[11px] font-mono text-slate-400">Skill Analysis</p>
          <h3 className="font-display text-sm font-bold text-cyan-300 mt-0.5 mb-5">
            {metrics.hasProgress ? 'YOUR COMPLETION BY LEVEL' : 'CURRICULUM DEPTH BY LEVEL'}
          </h3>
          <div className="grid grid-cols-3 gap-4 items-end h-32">
            {metrics.bars.map((bar, idx) => (
              <div key={bar.label} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-mono text-slate-200 tabular-nums">{bar.value}%</span>
                <div className="w-full max-w-[46px] h-20 rounded-md bg-white/5 overflow-hidden flex items-end">
                  <motion.div
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.65, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                    style={{
                      height: `${Math.max(16, bar.value)}%`,
                      transformOrigin: 'bottom',
                    }}
                    className={`w-full rounded-t-md bg-gradient-to-t ${bar.gradient} shadow-[0_0_20px_rgba(34,211,238,0.35)]`}
                  />
                </div>
                <span className="text-[11px] text-slate-300">{bar.label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 2. Skill Development Gaps (Glowing SVG Rings) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="rounded-xl p-5 bg-[#110A2B] border border-fuchsia-400/25 text-white flex flex-col justify-between"
        >
          <div>
            <p className="text-[11px] font-mono text-slate-400">Skill Development Gaps</p>
            <h3 className="font-display text-sm font-bold text-fuchsia-300 mt-0.5 mb-4">
              ACTIVE ROLE READINESS
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-4 items-center justify-items-center py-1">
            {[
              { label: 'Software Eng.', pct: metrics.sePct, color: '#22D3EE', id: 'software-engineer' },
              { label: 'AI Engineer', pct: metrics.aiPct, color: '#E879F9', id: 'ai-engineer' },
            ].map((ring) => {
              const r = 34;
              const circ = 2 * Math.PI * r;
              const offset = circ - (circ * Math.max(4, ring.pct)) / 100;
              return (
                <button
                  key={ring.id}
                  type="button"
                  onClick={() => navigate(`/careers/${ring.id}`)}
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <div className="relative w-24 h-24">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 84 84">
                      <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                      <motion.circle
                        cx="42"
                        cy="42"
                        r={r}
                        fill="none"
                        stroke={ring.color}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        initial={{ strokeDashoffset: circ }}
                        whileInView={{ strokeDashoffset: offset }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-lg font-bold tabular-nums text-white">
                      {ring.pct}%
                    </span>
                  </div>
                  <span className="text-xs text-slate-300 group-hover:text-white transition-colors">
                    {ring.label}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* 3. Career Path Progress Stepped Timeline */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, delay: 0.16 }}
          className="rounded-xl p-5 bg-[#110A2B] border border-amber-400/25 text-white flex flex-col justify-between"
        >
          <div>
            <p className="text-[11px] font-mono text-slate-400">Career Path Progress</p>
            <h3 className="font-display text-sm font-bold text-emerald-300 mt-0.5 mb-4">
              {metrics.completed} / {metrics.total} TOPICS COMPLETED
            </h3>
          </div>
          <div className="space-y-2.5 text-xs">
            {[
              { label: 'Foundations', stage: 'Stage 1', color: 'bg-emerald-400 text-slate-950', left: '0%', done: metrics.overallPct > 0 },
              { label: 'Core Skills', stage: 'Stage 2', color: 'bg-cyan-400 text-slate-950', left: '20%', done: metrics.overallPct >= 30 },
              { label: 'Advanced AI', stage: 'Stage 3', color: 'bg-violet-400 text-white', left: '42%', done: metrics.overallPct >= 65 },
              { label: 'Job Ready', stage: 'Target', color: 'bg-amber-400 text-slate-950', left: '64%', done: metrics.overallPct >= 90 },
            ].map((step) => (
              <div key={step.label} className="flex items-center gap-3">
                <span className="w-20 text-slate-300 shrink-0">{step.label}</span>
                <div className="flex-1 h-6 rounded bg-white/5 relative overflow-hidden">
                  <motion.div
                    initial={{ x: '-100%', opacity: 0 }}
                    whileInView={{ x: 0, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                    style={{ left: step.left, width: '36%' }}
                    className={`absolute top-0.5 bottom-0.5 rounded flex items-center justify-center gap-1 font-semibold text-[10px] ${step.color}`}
                  >
                    {step.done && <Check className="w-3 h-3" />}
                    <span>{step.stage}</span>
                  </motion.div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
