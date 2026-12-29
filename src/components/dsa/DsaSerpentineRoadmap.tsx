import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Binary,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Code2,
  Cpu,
  Eye,
  Flag,
  GitBranch,
  Hash,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  ListOrdered,
  MoveHorizontal,
  Network,
  Plus,
  Puzzle,
  Repeat,
  Rocket,
  Share2,
  Sigma,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  Trophy,
  Type,
  X,
} from 'lucide-react';

interface RoadmapStepNode {
  num: number;
  title: string;
  subtitle: string;
  moduleSlug: string;
  row: number;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROADMAP_ROWS: Array<{ row: number; dir: 'ltr' | 'rtl'; nodes: RoadmapStepNode[] }> = [
  {
    row: 1,
    dir: 'ltr',
    nodes: [
      { num: 1, title: 'DSA Basics', subtitle: '& Problem Solving', moduleSlug: 'complexity-fundamentals', row: 1, accent: 'from-violet-500/30 to-indigo-500/20', icon: Brain },
      { num: 2, title: 'Complexity Analysis', subtitle: '(Big O)', moduleSlug: 'complexity-fundamentals', row: 1, accent: 'from-cyan-500/25 to-violet-500/20', icon: Timer },
      { num: 3, title: 'Mathematical Fundamentals', subtitle: '(GCD, LCM, Prime, Mod)', moduleSlug: 'math-bit-manipulation', row: 1, accent: 'from-fuchsia-500/25 to-violet-500/20', icon: Plus },
      { num: 4, title: 'Arrays', subtitle: '(Basics, Operations, Subarrays)', moduleSlug: 'arrays', row: 1, accent: 'from-cyan-400/25 to-blue-500/20', icon: LayoutGrid },
      { num: 5, title: 'Strings', subtitle: '(Manipulation, Pattern Matching)', moduleSlug: 'strings', row: 1, accent: 'from-sky-500/25 to-indigo-500/20', icon: Type },
      { num: 6, title: 'Hashing', subtitle: '(HashMap, Set, Frequency)', moduleSlug: 'hashing', row: 1, accent: 'from-purple-500/25 to-fuchsia-500/20', icon: Hash },
    ],
  },
  {
    row: 2,
    dir: 'rtl',
    nodes: [
      { num: 7, title: 'Two Pointers', subtitle: '(Same/Opposite, Fast & Slow)', moduleSlug: 'two-pointers', row: 2, accent: 'from-violet-500/25 to-fuchsia-500/20', icon: MoveHorizontal },
      { num: 8, title: 'Sliding Window', subtitle: '(Fixed & Variable, Subarrays)', moduleSlug: 'sliding-window', row: 2, accent: 'from-indigo-500/25 to-cyan-500/20', icon: SlidersHorizontal },
      { num: 9, title: 'Prefix & Suffix Sums', subtitle: '(Range Queries, Diff Array)', moduleSlug: 'prefix-sums', row: 2, accent: 'from-purple-500/25 to-blue-500/20', icon: Sigma },
      { num: 10, title: 'Sorting', subtitle: '(Bubble, Merge, Quick, Heap)', moduleSlug: 'sorting', row: 2, accent: 'from-fuchsia-500/25 to-indigo-500/20', icon: ListOrdered },
      { num: 11, title: 'Binary Search', subtitle: '(Variants & Search on Answer)', moduleSlug: 'binary-search', row: 2, accent: 'from-cyan-500/25 to-indigo-500/20', icon: Target },
    ],
  },
  {
    row: 3,
    dir: 'ltr',
    nodes: [
      { num: 12, title: 'Matrices', subtitle: '(Traversal, Rotation, Spiral)', moduleSlug: 'matrices', row: 3, accent: 'from-cyan-500/25 to-violet-500/20', icon: LayoutGrid },
      { num: 13, title: 'Bit Manipulation', subtitle: '(AND, OR, XOR, Bitmasking)', moduleSlug: 'math-bit-manipulation', row: 3, accent: 'from-blue-500/25 to-purple-500/20', icon: Binary },
      { num: 14, title: 'Linked Lists', subtitle: '(Singly, Doubly, Cycle, Reverse)', moduleSlug: 'linked-lists', row: 3, accent: 'from-violet-500/25 to-fuchsia-500/20', icon: Link2 },
      { num: 15, title: 'Stacks', subtitle: '(Push, Pop, Expression, NGE)', moduleSlug: 'stacks', row: 3, accent: 'from-fuchsia-500/25 to-pink-500/20', icon: Layers },
      { num: 16, title: 'Queues', subtitle: '(Queue, Deque, Applications)', moduleSlug: 'queues-deques', row: 3, accent: 'from-indigo-500/25 to-cyan-500/20', icon: Code2 },
    ],
  },
  {
    row: 4,
    dir: 'rtl',
    nodes: [
      { num: 17, title: 'Heaps / Priority Queue', subtitle: '(Min/Max Heap, Top K, Kth)', moduleSlug: 'heaps', row: 4, accent: 'from-fuchsia-500/25 to-violet-500/20', icon: TrendingUp },
      { num: 18, title: 'Monotonic Stack & Queue', subtitle: '(Next Greater, Histogram)', moduleSlug: 'monotonic-structures', row: 4, accent: 'from-cyan-500/25 to-purple-500/20', icon: Layers },
      { num: 19, title: 'Recursion', subtitle: '(Basics, Call Stack, Tree Rec)', moduleSlug: 'recursion', row: 4, accent: 'from-purple-500/25 to-pink-500/20', icon: Repeat },
      { num: 20, title: 'Backtracking', subtitle: '(Subsets, N-Queens, Sudoku)', moduleSlug: 'backtracking', row: 4, accent: 'from-indigo-500/25 to-violet-500/20', icon: Puzzle },
      { num: 21, title: 'Trees', subtitle: '(Traversals, Views, Diameter, LCA)', moduleSlug: 'trees', row: 4, accent: 'from-emerald-500/20 to-cyan-500/20', icon: GitBranch },
    ],
  },
  {
    row: 5,
    dir: 'ltr',
    nodes: [
      { num: 22, title: 'Binary Search Tree', subtitle: '(Insert, Delete, Validate, Kth)', moduleSlug: 'bst', row: 5, accent: 'from-cyan-500/25 to-blue-500/20', icon: GitBranch },
      { num: 23, title: 'Advanced Trees', subtitle: '(AVL, Segment, Fenwick Tree)', moduleSlug: 'advanced-trees', row: 5, accent: 'from-emerald-500/20 to-teal-500/20', icon: Sparkles },
      { num: 24, title: 'Graphs', subtitle: '(BFS, DFS, Cycle, Topo Sort)', moduleSlug: 'graphs', row: 5, accent: 'from-fuchsia-500/25 to-violet-500/20', icon: Network },
      { num: 25, title: 'Union-Find (DSU)', subtitle: '(Components, Path Compression)', moduleSlug: 'graphs', row: 5, accent: 'from-purple-500/25 to-indigo-500/20', icon: Share2 },
      { num: 26, title: 'Greedy Algorithms', subtitle: '(Activity, Intervals, MST)', moduleSlug: 'greedy', row: 5, accent: 'from-amber-500/25 to-fuchsia-500/20', icon: Trophy },
      { num: 27, title: 'Dynamic Programming', subtitle: '(1D, 2D, Knapsack, LIS, LCS)', moduleSlug: 'dynamic-programming', row: 5, accent: 'from-pink-500/25 to-violet-500/20', icon: Cpu },
    ],
  },
];

// Full continuous serpentine SVG track matching the 5-row poster path
const SERPENTINE_PATH =
  'M 95 92 L 905 92 C 962 92 962 248 905 248 L 95 248 C 38 248 38 408 95 408 L 905 408 C 962 408 962 568 905 568 L 95 568 C 38 568 38 728 95 728 L 880 728';

const STUDY_PLAN_PHASES = [
  { phase: 'Phase 1 (1–6)', weeks: 'Week 1–2', label: 'Basics', slug: 'arrays' },
  { phase: 'Phase 2 (7–11)', weeks: 'Week 3–4', label: 'Core Techniques', slug: 'sliding-window' },
  { phase: 'Phase 3 (12–16)', weeks: 'Week 5–6', label: 'DS Fundamentals', slug: 'linked-lists' },
  { phase: 'Phase 4 (17–21)', weeks: 'Week 7–8', label: 'Advanced DS', slug: 'trees' },
  { phase: 'Phase 5 (22–27)', weeks: 'Week 9–12', label: 'Graphs, Greedy, DP', slug: 'dynamic-programming' },
];

export function DsaSerpentineRoadmap({
  selectedSlug,
  completedSlugs,
  onSelectModule,
  onOpenVisualizers,
  onOpenPractice,
  onOpenQuizzes,
  onOpenChallenges,
  onOpenInterviews,
}: {
  selectedSlug: string;
  completedSlugs: Set<string>;
  onSelectModule: (slug: string) => void;
  onOpenVisualizers: (slug?: string) => void;
  onOpenPractice: (slug?: string) => void;
  onOpenQuizzes: () => void;
  onOpenChallenges: () => void;
  onOpenInterviews: () => void;
}) {
  const [showPoster, setShowPoster] = useState(false);

  return (
    <section className="rounded-3xl border border-violet-400/40 bg-[#07031A] p-4 sm:p-6 space-y-5 relative overflow-hidden">
      {/* Ambient animated cosmic glow blobs */}
      <motion.div
        aria-hidden
        animate={{ opacity: [0.28, 0.5, 0.28], scale: [1, 1.08, 1] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-fuchsia-600/20 blur-3xl"
      />
      <motion.div
        aria-hidden
        animate={{ opacity: [0.22, 0.42, 0.22], scale: [1, 1.12, 1] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl"
      />

      {/* Poster Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-violet-400/25 pb-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-fuchsia-500 to-cyan-400 flex items-center justify-center font-black text-slate-950 text-xs">
              D
            </span>
            <span className="font-headline font-black text-white tracking-wide text-lg">NEXORA</span>
          </div>
          <p className="text-[10px] tracking-wider uppercase text-slate-300">
            THE NEXT STEP STARTS HERE.
          </p>
        </div>

        <div className="text-center flex-1 min-w-[240px]">
          <h2 className="font-headline text-2xl sm:text-3xl font-black tracking-tight">
            <span className="text-white">DSA </span>
            <span className="bg-gradient-to-r from-fuchsia-400 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
              ROADMAP
            </span>
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-slate-200">
            Complete Data Structures & Algorithms Journey –{' '}
            <span className="text-amber-300 font-bold">27 Topics</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPoster(true)}
            className="px-3 py-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" /> Original Design
          </button>
          <span className="hidden sm:inline-flex px-3 py-1.5 rounded-full border border-violet-400/45 bg-violet-500/15 text-[11px] font-bold italic text-violet-100">
            A to Z DSA Learning Path
          </span>
        </div>
      </div>

      {/* Main Grid: Serpentine Path + Right Summary Sidebar */}
      <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Serpentine 27-Topic Animated Track */}
        <div className="xl:col-span-9 relative">
          {/* Desktop Animated Glowing Serpentine Track (SVG behind cards) */}
          <svg
            aria-hidden
            viewBox="0 0 1000 810"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full z-0"
          >
            <defs>
              <linearGradient id="dsaRoadGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A855F7" />
                <stop offset="35%" stopColor="#22D3EE" />
                <stop offset="70%" stopColor="#E879F9" />
                <stop offset="100%" stopColor="#FACC15" />
              </linearGradient>
              <filter id="dsaGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Outer ambient track */}
            <path d={SERPENTINE_PATH} fill="none" stroke="url(#dsaRoadGrad)" strokeWidth="8" strokeOpacity="0.22" strokeLinecap="round" />
            {/* Crisp core line */}
            <path d={SERPENTINE_PATH} fill="none" stroke="url(#dsaRoadGrad)" strokeWidth="3.2" filter="url(#dsaGlow)" strokeLinecap="round" />
            {/* Animated flowing dashed energy pulses */}
            <path
              d={SERPENTINE_PATH}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeDasharray="14 28"
              strokeOpacity="0.9"
              strokeLinecap="round"
            >
              <animate attributeName="stroke-dashoffset" from="420" to="0" dur="5.5s" repeatCount="indefinite" />
            </path>

            {/* Moving glowing energy orbs traveling the full 1 → 27 path */}
            <circle r="7" fill="#22D3EE" filter="url(#dsaGlow)">
              <animateMotion dur="14s" repeatCount="indefinite" path={SERPENTINE_PATH} />
            </circle>
            <circle r="5" fill="#F472B6" filter="url(#dsaGlow)">
              <animateMotion dur="14s" begin="4.6s" repeatCount="indefinite" path={SERPENTINE_PATH} />
            </circle>
            <circle r="4.5" fill="#FACC15" filter="url(#dsaGlow)">
              <animateMotion dur="14s" begin="9.2s" repeatCount="indefinite" path={SERPENTINE_PATH} />
            </circle>
          </svg>

          {/* 5 Serpentine Rows */}
          <div className="relative z-10 space-y-5 lg:space-y-7 py-2">
            {ROADMAP_ROWS.map(({ row, dir, nodes }) => {
              const displayNodes = dir === 'rtl' ? [...nodes].reverse() : nodes;
              const isRow1 = row === 1;
              const isRow5 = row === 5;
              const colClass =
                isRow1 || isRow5
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-7'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';

              return (
                <div key={row} className="space-y-1.5">
                  <div className="flex items-center justify-between lg:hidden px-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Phase {row} ({nodes[0].num}–{nodes[nodes.length - 1].num})
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {dir === 'ltr' ? 'Left → Right' : 'Right → Left'}
                    </span>
                  </div>

                  <div className={`grid ${colClass} gap-2.5 sm:gap-3 items-stretch`}>
                    {/* Animated START node at beginning of Row 1 */}
                    {isRow1 && (
                      <motion.button
                        type="button"
                        onClick={() => onSelectModule('complexity-fundamentals')}
                        animate={{ y: [0, -5, 0] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                        className="rounded-2xl border-2 border-fuchsia-400/80 bg-gradient-to-b from-fuchsia-600/35 to-[#17093B] p-2.5 flex flex-col items-center justify-center gap-1 shadow-[0_0_24px_rgba(217,70,239,0.45)] cursor-pointer"
                      >
                        <motion.span
                          animate={{ x: [-2, 3, -2], rotate: [-4, 6, -4] }}
                          transition={{ duration: 0.75, repeat: Infinity, ease: 'easeInOut' }}
                          className="text-2xl leading-none"
                          aria-hidden
                        >
                          🏃
                        </motion.span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-[11px] font-black text-slate-950 tracking-wider">
                          START
                        </span>
                      </motion.button>
                    )}

                    {displayNodes.map((node) => {
                      const Icon = node.icon;
                      const done = completedSlugs.has(node.moduleSlug);
                      const active = selectedSlug === node.moduleSlug;
                      return (
                        <motion.button
                          key={node.num}
                          type="button"
                          onClick={() => onSelectModule(node.moduleSlug)}
                          whileHover={{ y: -4, scale: 1.03 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                          className={`relative text-left rounded-2xl border p-2.5 pt-4 flex flex-col items-center text-center justify-between gap-1.5 backdrop-blur-md cursor-pointer transition-colors ${
                            active
                              ? 'border-cyan-300 bg-gradient-to-b from-cyan-500/30 to-[#140B38] shadow-[0_0_22px_rgba(34,211,238,0.45)]'
                              : done
                              ? 'border-emerald-400/75 bg-gradient-to-b from-emerald-500/25 to-[#081A24] shadow-[0_0_16px_rgba(16,185,129,0.3)]'
                              : `border-violet-400/45 bg-gradient-to-b ${node.accent} bg-[#110829]/90 hover:border-cyan-400`
                          }`}
                        >
                          {/* Number Badge sitting on the serpentine line */}
                          <span
                            className={`absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 text-[10px] font-black flex items-center justify-center shadow ${
                              done
                                ? 'bg-emerald-400 border-emerald-200 text-slate-950'
                                : active
                                ? 'bg-cyan-300 border-white text-slate-950'
                                : 'bg-[#09041E] border-violet-300 text-white'
                            }`}
                          >
                            {done ? '✓' : node.num}
                          </span>

                          <div className="mt-1 w-8 h-8 rounded-xl bg-black/35 border border-white/15 flex items-center justify-center">
                            <Icon className={`w-4 h-4 ${done ? 'text-emerald-300' : active ? 'text-cyan-200' : 'text-violet-100'}`} />
                          </div>

                          <div className="space-y-0.5">
                            <p className="text-[11px] font-extrabold text-white leading-tight">{node.title}</p>
                            <p className="text-[9px] text-slate-300 leading-snug">{node.subtitle}</p>
                          </div>

                          {/* Subtle directional arrow indicator between cards */}
                          <span
                            aria-hidden
                            className={`hidden lg:flex absolute top-1/2 -translate-y-1/2 text-[10px] font-black text-cyan-300/80 ${
                              dir === 'ltr' ? '-right-2.5' : '-left-2.5 rotate-180'
                            }`}
                          >
                            <ChevronRight className="w-3 h-3" />
                          </span>
                        </motion.button>
                      );
                    })}

                    {/* Animated DSA MASTER pedestal at end of Row 5 */}
                    {isRow5 && (
                      <motion.button
                        type="button"
                        onClick={() => onOpenPractice('dynamic-programming')}
                        animate={{ scale: [1, 1.04, 1] }}
                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="rounded-2xl border-2 border-amber-300/80 bg-gradient-to-b from-fuchsia-600/35 via-violet-800/40 to-amber-500/20 p-2.5 flex flex-col items-center justify-center gap-1 shadow-[0_0_28px_rgba(250,204,21,0.38)] cursor-pointer"
                      >
                        <motion.div
                          animate={{ rotate: [-8, 10, -8] }}
                          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                        >
                          <Flag className="w-6 h-6 text-fuchsia-300 fill-fuchsia-400" />
                        </motion.div>
                        <span className="font-headline text-xs font-black text-amber-300 leading-tight text-center">
                          DSA<br />MASTER
                        </span>
                      </motion.button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Info Sidebar matching the uploaded poster */}
        <aside className="xl:col-span-3 space-y-3.5">
          {/* 1. Roadmap Overview */}
          <div className="rounded-2xl border border-violet-400/35 bg-[#11082B]/90 p-4 space-y-2">
            <h3 className="font-headline text-sm font-extrabold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-fuchsia-400" /> Roadmap Overview
            </h3>
            <ul className="space-y-1.5 text-[11px] text-slate-200">
              {[
                '27 Core DSA Topics',
                'Beginner → Advanced',
                'Concepts + Visualizations',
                '500–600 Practice Problems',
                'Interview & Contest Ready',
              ].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 2. Study Plan (Suggested) */}
          <div className="rounded-2xl border border-violet-400/35 bg-[#11082B]/90 p-4 space-y-2">
            <h3 className="font-headline text-sm font-extrabold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-300" /> Study Plan <span className="text-[10px] font-normal text-slate-400">(Suggested)</span>
            </h3>
            <div className="space-y-1.5 text-[11px]">
              {STUDY_PLAN_PHASES.map((sp) => (
                <button
                  key={sp.phase}
                  type="button"
                  onClick={() => onSelectModule(sp.slug)}
                  className="w-full text-left flex items-center justify-between gap-1 px-2 py-1 rounded-lg hover:bg-white/[0.06] cursor-pointer transition-colors"
                >
                  <span className="font-bold text-amber-300 shrink-0">{sp.phase}</span>
                  <span className="text-slate-300 truncate">{sp.weeks} ({sp.label})</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Practice Target */}
          <div className="rounded-2xl border border-violet-400/35 bg-[#11082B]/90 p-4 space-y-2">
            <h3 className="font-headline text-sm font-extrabold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-fuchsia-300" /> Practice Target
            </h3>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-200 font-semibold">Total Problems:</span>
              <span className="px-2.5 py-0.5 rounded-lg bg-amber-300 text-slate-950 font-black">500 – 600</span>
            </div>
            <div className="space-y-1 text-[11px] pt-1 border-t border-white/10">
              <div className="flex justify-between text-emerald-300 font-semibold"><span>✓ Easy</span><span>200 – 250</span></div>
              <div className="flex justify-between text-amber-300 font-semibold"><span>✓ Medium</span><span>250 – 300</span></div>
              <div className="flex justify-between text-rose-300 font-semibold"><span>✓ Hard</span><span>50 – 100</span></div>
            </div>
          </div>

          {/* 4. Final Outcome */}
          <div className="rounded-2xl border border-violet-400/35 bg-[#11082B]/90 p-4 space-y-2">
            <h3 className="font-headline text-sm font-extrabold text-white flex items-center gap-2">
              <Rocket className="w-4 h-4 text-cyan-300" /> Final Outcome
            </h3>
            <ul className="space-y-1.5 text-[11px] text-slate-200">
              {[
                'Strong DSA & Problem Solving',
                'Interview (Product & Service) Ready',
                'Competitive Programming Ready',
                'Builds Logic & Analytical Thinking',
              ].map((o) => (
                <li key={o} className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {/* Bottom Action Bar matching the poster */}
      <div className="relative z-10 rounded-2xl border border-violet-400/40 bg-gradient-to-r from-[#180A3D] via-[#0F0B31] to-[#180A3D] px-4 py-2.5 flex flex-wrap items-center justify-around gap-3 text-xs font-bold">
        <button type="button" onClick={() => onOpenVisualizers()} className="text-cyan-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer">
          <Eye className="w-3.5 h-3.5" /> Learn with Visualizations
        </button>
        <span className="hidden sm:inline text-violet-500">|</span>
        <button type="button" onClick={() => onOpenPractice()} className="text-white hover:text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer">
          <Code2 className="w-3.5 h-3.5" /> Solve 500+ Practice Problems
        </button>
        <span className="hidden sm:inline text-violet-500">|</span>
        <button type="button" onClick={onOpenQuizzes} className="text-amber-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer">
          <Trophy className="w-3.5 h-3.5" /> Topic Quizzes
        </button>
        <span className="hidden sm:inline text-violet-500">|</span>
        <button type="button" onClick={onOpenChallenges} className="text-fuchsia-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer">
          <Sparkles className="w-3.5 h-3.5" /> Coding Challenges
        </button>
        <span className="hidden sm:inline text-violet-500">|</span>
        <button type="button" onClick={onOpenInterviews} className="text-emerald-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer">
          <Rocket className="w-3.5 h-3.5" /> Mock Interviews
        </button>
      </div>

      {/* Original Uploaded Poster Modal */}
      <AnimatePresence>
        {showPoster && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowPoster(false)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl w-full rounded-2xl border border-violet-400/50 bg-[#0A051D] p-3 space-y-2"
            >
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-bold text-cyan-200">NEXORA DSA Roadmap Poster</span>
                <button
                  type="button"
                  onClick={() => setShowPoster(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src="/assets/aistudio/image_7f6a4871.png"
                alt="NEXORA DSA Roadmap 27 Topics"
                className="w-full rounded-xl object-contain max-h-[82vh]"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
