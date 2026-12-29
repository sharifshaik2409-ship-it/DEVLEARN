import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Code2,
  Lightbulb,
  Play,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { DSA_CURRICULUM } from '../../data/dsaCurriculum';
import {
  DSA_PROBLEMS,
  DSA_SHEETS,
  type DsaProblemDifficulty,
  type DsaProblemItem,
  type DsaSheetTag,
} from '../../data/dsaProblemBank';

interface TestResultRow {
  label: string;
  passed: boolean;
  expected: string;
  actual: string;
  ms: number;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

export function DsaPracticeArena({
  initialModuleFilter,
  solvedSlugs,
  bookmarkedSlugs,
  onToggleBookmark,
  onSubmitProblem,
}: {
  initialModuleFilter?: string;
  solvedSlugs: Set<string>;
  bookmarkedSlugs: Set<string>;
  onToggleBookmark: (slug: string) => void;
  onSubmitProblem: (problem: DsaProblemItem, status: 'Accepted' | 'Attempted') => void;
}) {
  const [query, setQuery] = useState('');
  const [diffFilter, setDiffFilter] = useState<'All' | DsaProblemDifficulty>('All');
  const [sheetFilter, setSheetFilter] = useState<'All' | DsaSheetTag>('All');
  const [moduleFilter, setModuleFilter] = useState<string>(initialModuleFilter || 'All');
  const [runnableOnly, setRunnableOnly] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState<string>(DSA_PROBLEMS[0].slug);
  const [codeMap, setCodeMap] = useState<Record<string, string>>({});
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [solLang, setSolLang] = useState<'js' | 'py'>('js');
  const [results, setResults] = useState<TestResultRow[] | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DSA_PROBLEMS.filter((p) => {
      if (diffFilter !== 'All' && p.difficulty !== diffFilter) return false;
      if (sheetFilter !== 'All' && !p.sheets.includes(sheetFilter)) return false;
      if (moduleFilter !== 'All' && p.moduleSlug !== moduleFilter) return false;
      if (runnableOnly && !p.fnName) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.pattern.toLowerCase().includes(q) ||
        p.companies.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [query, diffFilter, sheetFilter, moduleFilter, runnableOnly]);

  const problem = DSA_PROBLEMS.find((p) => p.slug === selectedSlug) || filtered[0] || DSA_PROBLEMS[0];
  const currentCode = codeMap[problem.slug] ?? problem.starterJs ?? `// Write your notes or pseudocode for ${problem.title}\n`;

  const selectProblem = (p: DsaProblemItem) => {
    setSelectedSlug(p.slug);
    setHintLevel(0);
    setShowSolution(false);
    setResults(null);
    setRunError(null);
  };

  const runTests = () => {
    if (!problem.fnName || !problem.tests) return;
    setRunError(null);
    try {
      const factory = new Function(`"use strict"; ${currentCode}\n; return typeof ${problem.fnName} === 'function' ? ${problem.fnName} : null;`);
      const fn = factory() as ((...args: unknown[]) => unknown) | null;
      if (!fn) {
        setRunError(`Function "${problem.fnName}" not found. Keep the starter signature intact.`);
        setResults(null);
        return;
      }
      const rows: TestResultRow[] = problem.tests.map((tc) => {
        const clonedArgs = JSON.parse(JSON.stringify(tc.args)) as unknown[];
        const t0 = performance.now();
        const actual = fn(...clonedArgs);
        const ms = Number((performance.now() - t0).toFixed(2));
        return {
          label: tc.label,
          passed: deepEqual(actual, tc.expected),
          expected: JSON.stringify(tc.expected),
          actual: JSON.stringify(actual),
          ms,
        };
      });
      setResults(rows);
      const allPass = rows.every((r) => r.passed);
      onSubmitProblem(problem, allPass ? 'Accepted' : 'Attempted');
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Runtime error executing code.');
      setResults(null);
    }
  };

  const diffTone = (d: DsaProblemDifficulty) =>
    d === 'Easy'
      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
      : d === 'Medium'
      ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
      : 'bg-rose-500/20 text-rose-200 border-rose-400/40';

  return (
    <div className="space-y-4">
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
          <label className="inline-flex items-center gap-1.5 text-xs text-cyan-200 cursor-pointer">
            <input
              type="checkbox"
              checked={runnableOnly}
              onChange={(e) => setRunnableOnly(e.target.checked)}
              className="accent-cyan-400"
            />
            Interactive JS Tests
          </label>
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
            Showing {filtered.length} of {DSA_PROBLEMS.length} curated problems
          </span>
        </div>
      </div>

      {/* Split-view Problem List + Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2 max-h-[680px] overflow-y-auto pr-1">
          {filtered.map((p) => {
            const active = p.slug === problem.slug;
            const solved = solvedSlugs.has(p.slug);
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => selectProblem(p)}
                className={`w-full text-left rounded-xl border p-3 transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-[#17123E] border-cyan-400'
                    : solved
                    ? 'bg-[#0B1B22] border-emerald-400/40'
                    : 'bg-[#100926]/90 border-violet-400/20 hover:border-violet-400/45'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-white leading-snug">
                    {solved ? '✓ ' : ''}#{p.id} {p.title}
                  </span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${diffTone(p.difficulty)}`}>
                    {p.difficulty}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="text-cyan-300 font-semibold">{p.pattern}</span>
                  {p.fnName && <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-200 font-bold">Runnable JS</span>}
                  <span className="text-slate-500 ml-auto font-mono">{p.timeComplexity}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Coding Studio */}
        <section className="lg:col-span-7 rounded-2xl border border-violet-400/30 bg-[#0D0722]/95 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${diffTone(problem.difficulty)}`}>
                  {problem.difficulty}
                </span>
                <span className="text-[10px] text-cyan-300 font-semibold">{problem.pattern}</span>
                <span className="text-[10px] font-mono text-slate-400">
                  Time {problem.timeComplexity} · Space {problem.spaceComplexity}
                </span>
              </div>
              <h3 className="font-headline text-lg font-extrabold text-white">{problem.title}</h3>
              <p className="text-xs text-slate-200 leading-relaxed">{problem.summary}</p>
            </div>
            <div className="flex gap-1.5">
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
              <button
                type="button"
                onClick={() => onSubmitProblem(problem, 'Accepted')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer inline-flex items-center gap-1 ${
                  solvedSlugs.has(problem.slug)
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                    : 'bg-violet-600 hover:bg-violet-500 border-violet-400 text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {solvedSlugs.has(problem.slug) ? 'Solved' : 'Mark Solved'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[10px]">
            {problem.sheets.map((s) => (
              <span key={s} className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-semibold">
                {s}
              </span>
            ))}
            {problem.companies.map((c) => (
              <span key={c} className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/10 text-slate-300">
                {c}
              </span>
            ))}
          </div>

          {/* Code Editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-bold inline-flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-cyan-300" />
                {problem.fnName ? `JavaScript Sandbox (${problem.fnName})` : 'Scratchpad / Pseudocode Notes'}
              </span>
              {problem.fnName && (
                <button
                  type="button"
                  onClick={runTests}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> Run Tests
                </button>
              )}
            </div>
            <textarea
              rows={8}
              spellCheck={false}
              value={currentCode}
              onChange={(e) => setCodeMap((m) => ({ ...m, [problem.slug]: e.target.value }))}
              className="w-full rounded-xl bg-[#050310] border border-white/15 p-3 font-mono text-xs text-cyan-100 leading-relaxed focus:outline-none focus:border-cyan-400"
            />
            {runError && (
              <div className="rounded-xl bg-rose-950/50 border border-rose-400/50 p-3 text-xs text-rose-200 font-mono">
                {runError}
              </div>
            )}
            {results && (
              <div className="space-y-1.5">
                {results.map((r) => (
                  <div
                    key={r.label}
                    className={`rounded-xl border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
                      r.passed
                        ? 'bg-emerald-950/35 border-emerald-400/40 text-emerald-100'
                        : 'bg-rose-950/35 border-rose-400/40 text-rose-100'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      {r.passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                      {r.label} ({r.ms}ms)
                    </span>
                    <span className="font-mono text-[11px]">
                      Expected: {r.expected} | Actual: {r.actual}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Progressive Hints */}
          <div className="rounded-xl bg-black/35 border border-white/10 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300 inline-flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" /> Progressive Hints ({hintLevel}/3)
              </span>
              <div className="flex gap-1.5">
                {hintLevel < 3 && (
                  <button
                    type="button"
                    onClick={() => setHintLevel((h) => Math.min(3, h + 1))}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-bold cursor-pointer"
                  >
                    Reveal Hint {hintLevel + 1}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSolution((s) => !s)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" /> {showSolution ? 'Hide Approach' : 'View Approach & Code'}
                </button>
              </div>
            </div>
            {problem.hints.slice(0, hintLevel).map((h, i) => (
              <p key={i} className="text-xs text-amber-100/90 pl-2 border-l-2 border-amber-400/60">
                <strong>Hint {i + 1}:</strong> {h}
              </p>
            ))}
            {showSolution && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-xs text-slate-200">
                  <strong className="text-cyan-300">Optimal Approach:</strong> {problem.approach}
                </p>
                {(problem.solutionJs || problem.solutionPy) && (
                  <div className="space-y-1.5">
                    <div className="flex gap-1.5">
                      {problem.solutionJs && (
                        <button
                          type="button"
                          onClick={() => setSolLang('js')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            solLang === 'js' ? 'bg-white text-slate-950' : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          JavaScript
                        </button>
                      )}
                      {problem.solutionPy && (
                        <button
                          type="button"
                          onClick={() => setSolLang('py')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            solLang === 'py' ? 'bg-white text-slate-950' : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          Python
                        </button>
                      )}
                    </div>
                    <pre className="rounded-xl bg-[#050310] border border-white/10 p-3 text-[11px] font-mono text-emerald-200 overflow-x-auto">
                      {solLang === 'py' && problem.solutionPy ? problem.solutionPy : problem.solutionJs || problem.solutionPy}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
