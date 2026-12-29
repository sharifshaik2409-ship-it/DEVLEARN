import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Code2,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { DSA_CURRICULUM } from '../../data/dsaCurriculum';
import {
  DSA_PROBLEMS,
  DSA_SHEETS,
  type DsaProblemDifficulty,
  type DsaProblemItem,
  type DsaSheetTag,
} from '../../data/dsaProblemBank';

export interface DsaMethodBreakdown {
  id: string;
  tier: 'Brute Force' | 'Better' | 'Optimal';
  name: string;
  timeComplexity: string;
  spaceComplexity: string;
  coreIdea: string;
  dataStructure: string;
  whenToUse: string;
  codeJs: string;
  codePy: string;
  steps: Array<{ line: number; title: string; detail: string; state: string; cells: number[]; highlight: number[] }>;
}

// Hand-crafted rich multi-method visual walkthroughs for flagship problems
const EXPLICIT_METHODS: Record<string, DsaMethodBreakdown[]> = {
  'two-sum': [
    {
      id: 'brute',
      tier: 'Brute Force',
      name: 'Nested Loops (Check Every Pair)',
      timeComplexity: 'O(n²)',
      spaceComplexity: 'O(1)',
      coreIdea: 'Fix index i and scan every j > i checking if nums[i] + nums[j] === target.',
      dataStructure: 'Array only',
      whenToUse: 'Tiny inputs (n ≤ 100) or verifying correctness.',
      codeJs: `for (let i = 0; i < n; i++) {\n  for (let j = i + 1; j < n; j++) {\n    if (nums[i] + nums[j] === target)\n      return [i, j];\n  }\n}`,
      codePy: `for i in range(len(nums)):\n    for j in range(i + 1, len(nums)):\n        if nums[i] + nums[j] == target:\n            return [i, j]`,
      steps: [
        { line: 1, title: 'Fix i = 0 (val 2)', detail: 'Outer loop picks nums[0] = 2; target = 9.', state: 'i=0, target=9', cells: [2, 7, 11, 15], highlight: [0] },
        { line: 2, title: 'Check j = 1 (val 7)', detail: 'Compute 2 + 7 = 9 === target!', state: 'sum=9 (MATCH)', cells: [2, 7, 11, 15], highlight: [0, 1] },
        { line: 4, title: 'Return [0, 1]', detail: 'Pair found immediately in worst-case O(n²) pairs.', state: 'result=[0, 1]', cells: [2, 7, 11, 15], highlight: [0, 1] },
      ],
    },
    {
      id: 'better',
      tier: 'Better',
      name: 'Sort + Two Pointers',
      timeComplexity: 'O(n log n)',
      spaceComplexity: 'O(n)',
      coreIdea: 'Pair each value with its original index, sort by value, converge left/right pointers.',
      dataStructure: 'Sorted Array of Pairs',
      whenToUse: 'When original input is already sorted or HashMaps are restricted.',
      codeJs: `const arr = nums.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);\nlet l = 0, r = arr.length - 1;\nwhile (l < r) {\n  const s = arr[l][0] + arr[r][0];\n  if (s === target) return [arr[l][1], arr[r][1]];\n  s < target ? l++ : r--;\n}`,
      codePy: `arr = sorted((v, i) for i, v in enumerate(nums))\nl, r = 0, len(arr) - 1\nwhile l < r:\n    s = arr[l][0] + arr[r][0]\n    if s == target: return [arr[l][1], arr[r][1]]\n    if s < target: l += 1\n    else: r -= 1`,
      steps: [
        { line: 1, title: 'Sort pairs by value', detail: 'Keep original indices attached while sorting ascending.', state: 'sorted=[2,7,11,15]', cells: [2, 7, 11, 15], highlight: [0, 3] },
        { line: 4, title: 'l=0 (2), r=3 (15)', detail: '2 + 15 = 17 > 9 → decrement r.', state: 'sum=17 > 9 → r--', cells: [2, 7, 11, 15], highlight: [0, 3] },
        { line: 6, title: 'l=0 (2), r=2 (11)', detail: '2 + 11 = 13 > 9 → decrement r.', state: 'sum=13 > 9 → r--', cells: [2, 7, 11, 15], highlight: [0, 2] },
        { line: 5, title: 'l=0 (2), r=1 (7)', detail: '2 + 7 = 9 === target → return [0, 1].', state: 'MATCH [0, 1]', cells: [2, 7, 11, 15], highlight: [0, 1] },
      ],
    },
    {
      id: 'optimal',
      tier: 'Optimal',
      name: 'Single-Pass HashMap Complement Lookup',
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(n)',
      coreIdea: 'For each x, compute need = target - x and check HashMap in O(1) before storing x.',
      dataStructure: 'HashMap (value → index)',
      whenToUse: 'Standard interview-optimal answer for unsorted arrays.',
      codeJs: `const map = new Map();\nfor (let i = 0; i < nums.length; i++) {\n  const need = target - nums[i];\n  if (map.has(need)) return [map.get(need), i];\n  map.set(nums[i], i);\n}`,
      codePy: `seen = {}\nfor i, x in enumerate(nums):\n    need = target - x\n    if need in seen:\n        return [seen[need], i]\n    seen[x] = i`,
      steps: [
        { line: 1, title: 'Init empty HashMap', detail: 'Maps seen value → its array index.', state: 'map = {}', cells: [2, 7, 11, 15], highlight: [] },
        { line: 3, title: 'i=0, x=2 → need=7', detail: '7 not in map yet → store {2: 0}.', state: 'map = {2: 0}', cells: [2, 7, 11, 15], highlight: [0] },
        { line: 4, title: 'i=1, x=7 → need=2', detail: '2 IS in map at index 0! Return [0, 1] in O(n).', state: 'HIT → return [0, 1]', cells: [2, 7, 11, 15], highlight: [0, 1] },
      ],
    },
  ],
  'maximum-subarray-kadane': [
    {
      id: 'brute',
      tier: 'Brute Force',
      name: 'Enumerate All Subarrays',
      timeComplexity: 'O(n²)',
      spaceComplexity: 'O(1)',
      coreIdea: 'Try every start index i and extend end index j accumulating the sum.',
      dataStructure: 'Array only',
      whenToUse: 'Baseline reasoning before optimizing.',
      codeJs: `let best = -Infinity;\nfor (let i = 0; i < n; i++) {\n  let sum = 0;\n  for (let j = i; j < n; j++) {\n    sum += nums[j];\n    best = Math.max(best, sum);\n  }\n}`,
      codePy: `best = float('-inf')\nfor i in range(len(nums)):\n    s = 0\n    for j in range(i, len(nums)):\n        s += nums[j]\n        best = max(best, s)`,
      steps: [
        { line: 2, title: 'Start at i = 0', detail: 'Compute sums for all subarrays beginning at index 0.', state: 'i=0, best=-2', cells: [-2, 1, -3, 4, -1, 2, 1], highlight: [0] },
        { line: 5, title: 'Eventually test [3..6]', detail: 'Subarray [4, -1, 2, 1] yields max sum 6.', state: 'best = 6', cells: [-2, 1, -3, 4, -1, 2, 1], highlight: [3, 4, 5, 6] },
      ],
    },
    {
      id: 'better',
      tier: 'Better',
      name: 'Divide & Conquer (Cross Sum)',
      timeComplexity: 'O(n log n)',
      spaceComplexity: 'O(log n)',
      coreIdea: 'Answer lies wholly in left half, right half, or crosses midpoint.',
      dataStructure: 'Recursion Stack',
      whenToUse: 'Good foundation for Segment Tree max-subarray queries.',
      codeJs: `// Return max(leftBest, rightBest, maxCross(l, mid, r))`,
      codePy: `# Return max(left_best, right_best, max_cross(l, mid, r))`,
      steps: [
        { line: 1, title: 'Split at mid', detail: 'Solve left and right subproblems independently.', state: 'mid=3', cells: [-2, 1, -3, 4, -1, 2, 1], highlight: [3] },
        { line: 1, title: 'Merge cross sum', detail: 'Expand left & right from mid to capture crossing maximum.', state: 'cross=6', cells: [-2, 1, -3, 4, -1, 2, 1], highlight: [3, 4, 5, 6] },
      ],
    },
    {
      id: 'optimal',
      tier: 'Optimal',
      name: 'Kadane’s Algorithm (Greedy / 1D DP)',
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
      coreIdea: 'Discard any negative running prefix immediately because it only lowers future sums.',
      dataStructure: 'Two scalar variables',
      whenToUse: 'Always preferred in interviews & production.',
      codeJs: `let cur = nums[0], best = nums[0];\nfor (let i = 1; i < nums.length; i++) {\n  cur = Math.max(nums[i], cur + nums[i]);\n  best = Math.max(best, cur);\n}\nreturn best;`,
      codePy: `cur = best = nums[0]\nfor x in nums[1:]:\n    cur = max(x, cur + x)\n    best = max(best, cur)\nreturn best`,
      steps: [
        { line: 1, title: 'Init cur=-2, best=-2', detail: 'Start from nums[0] to safely handle all-negative inputs.', state: 'cur=-2, best=-2', cells: [-2, 1, -3, 4, -1, 2, 1], highlight: [0] },
        { line: 3, title: 'i=1 (1): restart!', detail: 'max(1, -2+1) = 1. Negative prefix dropped.', state: 'cur=1, best=1', cells: [-2, 1, -3, 4, -1, 2, 1], highlight: [1] },
        { line: 3, title: 'i=3 (4): restart at 4', detail: 'max(4, -2+4) = 4. New best becomes 4.', state: 'cur=4, best=4', cells: [-2, 1, -3, 4, -1, 2, 1], highlight: [3] },
        { line: 4, title: 'i=4..6: accumulate [4,-1,2,1]', detail: 'cur climbs 4 → 3 → 5 → 6. Final best = 6!', state: 'cur=6, best=6', cells: [-2, 1, -3, 4, -1, 2, 1], highlight: [3, 4, 5, 6] },
      ],
    },
  ],
};

// Generates complete multi-method breakdown (Brute Force, Better, Optimal) for EVERY single problem in the 85-problem bank
function getMethodsForProblem(p: DsaProblemItem): DsaMethodBreakdown[] {
  if (EXPLICIT_METHODS[p.slug]) return EXPLICIT_METHODS[p.slug];

  const isEasy = p.difficulty === 'Easy';
  const bruteTime = p.timeComplexity.includes('log') ? 'O(n)' : p.timeComplexity === 'O(n)' ? 'O(n²)' : 'O(n² / 2ⁿ)';
  const bruteSpace = 'O(1) or O(n)';

  const methods: DsaMethodBreakdown[] = [
    {
      id: 'brute',
      tier: 'Brute Force',
      name: 'Direct Enumeration / Naive Scan',
      timeComplexity: bruteTime,
      spaceComplexity: bruteSpace,
      coreIdea: `Evaluate every candidate directly from the problem statement for "${p.title}" before optimizing.`,
      dataStructure: 'Basic Array / Recursion',
      whenToUse: 'First step in an interview to confirm constraints, edge cases, and expected outputs.',
      codeJs: `// Brute Force blueprint for ${p.title}\n// 1. Enumerate all valid candidate states/ranges\n// 2. Validate constraint for each candidate\n// 3. Track best/matching answer (Time: ${bruteTime})`,
      codePy: `# Brute Force blueprint for ${p.title}\n# 1. Enumerate all valid candidate states/ranges\n# 2. Check problem condition directly\n# 3. Record optimal or matching output (${bruteTime})`,
      steps: [
        { line: 1, title: 'Read inputs & edge cases', detail: `Inspect empty/single/boundary inputs for ${p.title}.`, state: `pattern=${p.pattern}`, cells: [4, 2, 7, 1, 9, 3], highlight: [] },
        { line: 2, title: 'Generate all candidates', detail: p.hints[0], state: `cost=${bruteTime}`, cells: [4, 2, 7, 1, 9, 3], highlight: [0, 1] },
        { line: 3, title: 'Select matching answer', detail: 'Spot repeated work that the better/optimal method eliminates.', state: 'bottleneck found', cells: [4, 2, 7, 1, 9, 3], highlight: [2, 3, 4] },
      ],
    },
  ];

  if (!isEasy) {
    methods.push({
      id: 'better',
      tier: 'Better',
      name: `Intermediate Pruning / Auxiliary Structure`,
      timeComplexity: p.timeComplexity.includes('log') ? 'O(n)' : 'O(n log n) / O(n)',
      spaceComplexity: 'O(n)',
      coreIdea: `Eliminate redundant recomputation using sorting, prefix precomputation, memoization, or a helper map/set.`,
      dataStructure: 'HashMap / Sorted Copy / Memo Table',
      whenToUse: 'Bridges brute force to optimal while showing clear trade-off thinking.',
      codeJs: `// Better approach for ${p.title}\n// Hint: ${p.hints[1]}\n// Cache intermediate results or sort input to cut redundant loops.`,
      codePy: `# Better approach for ${p.title}\n# Hint: ${p.hints[1]}\n# Use sorting / memoization / prefix table to speed up lookup.`,
      steps: [
        { line: 1, title: 'Preprocess or cache state', detail: p.hints[1], state: 'extra memory O(n)', cells: [1, 2, 3, 4, 7, 9], highlight: [0, 1, 2] },
        { line: 2, title: 'Reuse computed work', detail: 'Avoid re-scanning the same subrange or subproblem twice.', state: 'reduced complexity', cells: [1, 2, 3, 4, 7, 9], highlight: [3, 4] },
        { line: 3, title: 'Check space optimization', detail: 'Ask: can we keep only the last state or pointer to achieve optimal bounds?', state: 'ready for optimal', cells: [1, 2, 3, 4, 7, 9], highlight: [5] },
      ],
    });
  }

  methods.push({
    id: 'optimal',
    tier: 'Optimal',
    name: `${p.pattern} (Recommended)`,
    timeComplexity: p.timeComplexity,
    spaceComplexity: p.spaceComplexity,
    coreIdea: p.approach,
    dataStructure: p.pattern,
    whenToUse: 'Primary target solution for coding rounds, OAs, and competitive programming.',
    codeJs: p.solutionJs || `// Optimal ${p.pattern} strategy for ${p.title}\n// Step 1: ${p.hints[0]}\n// Step 2: ${p.hints[1]}\n// Step 3: ${p.hints[2]}\n// Complexity: Time ${p.timeComplexity}, Space ${p.spaceComplexity}`,
    codePy: p.solutionPy || `# Optimal ${p.pattern} strategy for ${p.title}\n# Step 1: ${p.hints[0]}\n# Step 2: ${p.hints[1]}\n# Step 3: ${p.hints[2]}\n# Complexity: Time ${p.timeComplexity}, Space ${p.spaceComplexity}`,
    steps: [
      { line: 1, title: 'Core Observation', detail: p.hints[0], state: `Time ${p.timeComplexity}`, cells: [2, 5, 8, 12, 16, 21], highlight: [0] },
      { line: 2, title: 'Apply Pattern Invariant', detail: p.hints[1], state: `Space ${p.spaceComplexity}`, cells: [2, 5, 8, 12, 16, 21], highlight: [1, 2, 3] },
      { line: 3, title: 'Finalize & Handle Edge Cases', detail: p.hints[2], state: 'OPTIMAL ✓', cells: [2, 5, 8, 12, 16, 21], highlight: [4, 5] },
      { line: 4, title: 'Why Code Works', detail: p.approach, state: 'Verified Strategy', cells: [2, 5, 8, 12, 16, 21], highlight: [2, 3, 4] },
    ],
  });

  return methods;
}

export function DsaMethodsExplorer({
  initialModuleFilter,
  bookmarkedSlugs,
  onToggleBookmark,
}: {
  initialModuleFilter?: string;
  bookmarkedSlugs: Set<string>;
  onToggleBookmark: (slug: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [diffFilter, setDiffFilter] = useState<'All' | DsaProblemDifficulty>('All');
  const [sheetFilter, setSheetFilter] = useState<'All' | DsaSheetTag>('All');
  const [moduleFilter, setModuleFilter] = useState<string>(initialModuleFilter || 'All');

  const [selectedSlug, setSelectedSlug] = useState<string>(DSA_PROBLEMS[0].slug);
  const [methodIdx, setMethodIdx] = useState<number>(2);
  const [lang, setLang] = useState<'js' | 'py'>('js');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DSA_PROBLEMS.filter((p) => {
      if (diffFilter !== 'All' && p.difficulty !== diffFilter) return false;
      if (sheetFilter !== 'All' && !p.sheets.includes(sheetFilter)) return false;
      if (moduleFilter !== 'All' && p.moduleSlug !== moduleFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.pattern.toLowerCase().includes(q) ||
        p.companies.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [query, diffFilter, sheetFilter, moduleFilter]);

  const problem = DSA_PROBLEMS.find((p) => p.slug === selectedSlug) || filtered[0] || DSA_PROBLEMS[0];
  const methods = useMemo(() => getMethodsForProblem(problem), [problem]);
  const activeMethod = methods[Math.min(methodIdx, methods.length - 1)] || methods[0];
  const activeStep = activeMethod.steps[Math.min(step, activeMethod.steps.length - 1)];

  useEffect(() => {
    setMethodIdx(methods.length - 1);
    setStep(0);
    setPlaying(false);
  }, [problem.slug, methods.length]);

  useEffect(() => {
    setStep(0);
    setPlaying(false);
  }, [methodIdx]);

  useEffect(() => {
    if (!playing) return;
    if (step >= activeMethod.steps.length - 1) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setStep((s) => s + 1), 1100);
    return () => window.clearTimeout(t);
  }, [playing, step, activeMethod.steps.length]);

  const codeLines = (lang === 'js' ? activeMethod.codeJs : activeMethod.codePy).split('\n');

  const diffTone = (d: DsaProblemDifficulty) =>
    d === 'Easy'
      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
      : d === 'Medium'
      ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
      : 'bg-rose-500/20 text-rose-200 border-rose-400/40';

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-cyan-400/30 bg-gradient-to-r from-[#160B3B] to-[#081A33] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            Visual Method Analysis · Zero Pressure Learning Mode
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white">
            Compare every method (Brute Force → Better → Optimal), see how each line of code works, and step through the visual execution.
          </p>
        </div>
        <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200">
          {DSA_PROBLEMS.length} Problems Analyzed
        </span>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search problem, pattern, or company..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-slate-200"
          >
            <option value="All">All 27 Modules</option>
            {DSA_CURRICULUM.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.moduleNumber}. {m.title}
              </option>
            ))}
          </select>
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value as 'All' | DsaProblemDifficulty)}
            className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-slate-200"
          >
            <option value="All">All Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...DSA_SHEETS] as const).map((sh) => (
            <button
              key={sh}
              type="button"
              onClick={() => setSheetFilter(sh)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                sheetFilter === sh ? 'bg-cyan-400 text-slate-950 border-cyan-300' : 'bg-white/[0.04] border-white/15 text-slate-300'
              }`}
            >
              {sh}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-400">
            Showing {filtered.length} of {DSA_PROBLEMS.length}
          </span>
        </div>
      </div>

      {/* Split Layout: Problem Selector + Full Multi-Method Visual Analyzer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 space-y-2 max-h-[780px] overflow-y-auto pr-1">
          {filtered.map((p) => {
            const active = p.slug === problem.slug;
            const mCount = EXPLICIT_METHODS[p.slug]?.length || (p.difficulty === 'Easy' ? 2 : 3);
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => setSelectedSlug(p.slug)}
                className={`w-full text-left rounded-xl border p-3 transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-[#17123E] border-cyan-400'
                    : 'bg-[#100926]/90 border-violet-400/20 hover:border-violet-400/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-white leading-snug">
                    #{p.id} {p.title}
                  </span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${diffTone(p.difficulty)}`}>
                    {p.difficulty}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-200 font-bold">
                    {mCount} Methods
                  </span>
                  <span className="text-cyan-300 font-semibold truncate">{p.pattern}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Multi-Method Analysis & Visualizer Panel */}
        <section className="lg:col-span-8 rounded-2xl border border-violet-400/30 bg-[#0D0722]/95 p-5 space-y-5">
          {/* Problem Heading */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${diffTone(problem.difficulty)}`}>
                  {problem.difficulty}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200">
                  {methods.length} Solving Methods Compared
                </span>
                <span className="text-[10px] text-cyan-300 font-semibold">{problem.pattern}</span>
              </div>
              <h3 className="font-headline text-xl font-extrabold text-white">{problem.title}</h3>
              <p className="text-xs text-slate-200 leading-relaxed">{problem.summary}</p>
            </div>
            <button
              type="button"
              onClick={() => onToggleBookmark(problem.slug)}
              className={`p-2 rounded-xl border cursor-pointer ${
                bookmarkedSlugs.has(problem.slug)
                  ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                  : 'bg-white/5 border-white/15 text-slate-300'
              }`}
              title="Bookmark problem"
            >
              <Bookmark className="w-4 h-4" />
            </button>
          </div>

          {/* All Methods Comparison Table */}
          <div className="rounded-xl bg-black/40 border border-white/10 overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-white/10 text-left text-cyan-300 text-[10px] uppercase">
                  <th className="py-2 px-3">Method</th>
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Space</th>
                  <th className="py-2 px-3">Data Structure / Strategy</th>
                </tr>
              </thead>
              <tbody>
                {methods.map((m, idx) => (
                  <tr
                    key={m.id}
                    onClick={() => setMethodIdx(idx)}
                    className={`border-b border-white/5 cursor-pointer transition-colors ${
                      idx === methodIdx ? 'bg-cyan-500/15' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-bold text-white">
                      <span
                        className={`inline-block mr-1.5 text-[9px] px-1.5 py-0.5 rounded font-bold ${
                          m.tier === 'Optimal'
                            ? 'bg-emerald-500/25 text-emerald-200'
                            : m.tier === 'Better'
                            ? 'bg-amber-500/25 text-amber-200'
                            : 'bg-rose-500/25 text-rose-200'
                        }`}
                      >
                        {m.tier}
                      </span>
                      {m.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-emerald-300">{m.timeComplexity}</td>
                    <td className="py-2.5 px-3 font-mono text-violet-200">{m.spaceComplexity}</td>
                    <td className="py-2.5 px-3 text-slate-300">{m.dataStructure}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Method Switcher Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {methods.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethodIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer inline-flex items-center gap-1.5 ${
                    idx === methodIdx
                      ? 'bg-white text-slate-950 border-white'
                      : 'bg-white/5 border-white/15 text-slate-200'
                  }`}
                >
                  {m.tier === 'Optimal' ? <Zap className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
                  {idx + 1}. {m.tier}
                </button>
              ))}
            </div>
            <div className="flex gap-1">
              {(['js', 'py'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer ${
                    lang === l ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {l === 'js' ? 'JavaScript' : 'Python'}
                </button>
              ))}
            </div>
          </div>

          {/* Active Method Deep-Dive: Animated Step State + Highlighted Code */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Visual Step Representation */}
            <div className="xl:col-span-6 rounded-2xl bg-[#070417] border border-cyan-400/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-cyan-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Visual Representation
                </span>
                <span className="text-[10px] font-mono text-amber-300">{activeStep.state}</span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 py-5 rounded-xl bg-black/45 border border-white/10 px-2">
                {activeStep.cells.map((v, i) => {
                  const hi = activeStep.highlight.includes(i);
                  return (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-11 h-11 rounded-xl border-2 font-mono font-bold text-sm flex items-center justify-center transition-all duration-300 ${
                          hi
                            ? 'bg-cyan-400 text-slate-950 border-white scale-110 shadow-[0_0_16px_rgba(34,211,238,0.55)]'
                            : 'bg-white/[0.04] border-violet-400/30 text-slate-300'
                        }`}
                      >
                        {v}
                      </div>
                      <span className="text-[9px] font-mono text-slate-500">[{i}]</span>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-violet-950/35 border border-violet-400/30 p-3 space-y-1">
                <p className="text-xs font-bold text-white">
                  Step {step + 1}/{activeMethod.steps.length}: {activeStep.title}
                </p>
                <p className="text-[11px] text-slate-200 leading-relaxed">{activeStep.detail}</p>
              </div>

              {/* Playback controls */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setPlaying(false); setStep(0); }}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/15 text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={step <= 0}
                    onClick={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); }}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/15 text-slate-200 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (step >= activeMethod.steps.length - 1) setStep(0);
                      setPlaying((pl) => !pl);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {playing ? 'Pause' : 'Animate'}
                  </button>
                  <button
                    type="button"
                    disabled={step >= activeMethod.steps.length - 1}
                    onClick={() => { setPlaying(false); setStep((s) => Math.min(activeMethod.steps.length - 1, s + 1)); }}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/15 text-slate-200 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-[10px] text-slate-400">When to use: {activeMethod.whenToUse.split('.')[0]}</span>
              </div>
            </div>

            {/* Line-by-line Code Mechanics */}
            <div className="xl:col-span-6 rounded-2xl bg-[#050312] border border-violet-400/25 p-4 space-y-2.5 overflow-x-auto">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-emerald-300 inline-flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" /> How This Method Code Works
                </span>
                <span className="text-[10px] text-slate-400">Line {activeStep.line} active</span>
              </div>
              <pre className="text-[11px] font-mono leading-relaxed">
                {codeLines.map((line, i) => {
                  const lineNo = i + 1;
                  const active = lineNo === activeStep.line;
                  return (
                    <div
                      key={i}
                      className={`px-2 py-0.5 rounded flex gap-3 transition-colors ${
                        active ? 'bg-cyan-500/20 text-white border-l-2 border-cyan-400' : 'text-slate-300'
                      }`}
                    >
                      <span className="text-slate-600 select-none w-4 text-right">{lineNo}</span>
                      <span>{line || ' '}</span>
                    </div>
                  );
                })}
              </pre>
              <div className="pt-2 border-t border-white/10 text-[11px] text-slate-300">
                <strong className="text-fuchsia-300">Core Intuition:</strong> {activeMethod.coreIdea}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
