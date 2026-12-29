import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { DSA_EXTERNAL_SOURCES } from '../../data/dsaProblemBank';
import {
  BIG_O_GRAPH_TABLE,
  BIG_O_SORTING_TABLE,
  BIG_O_STRUCTURES_TABLE,
  CONSTRAINT_GUIDE,
  DSA_PATTERNS,
  DSA_QUIZ_QUESTIONS,
  DSA_STUDY_PLANS,
} from '../../data/dsaReferenceData';

export function DsaPatternsTab() {
  const [lang, setLang] = useState<'js' | 'py'>('js');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-lg font-extrabold text-white">Core Interview Coding Patterns (12 Blueprints)</h2>
          <p className="text-xs text-slate-300">Spot the pattern signals, apply the canonical template, avoid classic traps.</p>
        </div>
        <div className="flex gap-1.5">
          {(['js', 'py'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`px-3 py-1 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                lang === l ? 'bg-cyan-400 text-slate-950 border-cyan-300' : 'bg-white/5 border-white/15 text-slate-200'
              }`}
            >
              {l === 'js' ? 'JavaScript' : 'Python'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {DSA_PATTERNS.map((pat) => (
          <article key={pat.id} className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-headline text-base font-bold text-white">{pat.name}</h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200">
                {pat.timeComplexity} · {pat.spaceComplexity}
              </span>
            </div>
            <p className="text-xs text-slate-200">{pat.whenToUse}</p>
            <div className="flex flex-wrap gap-1">
              {pat.signals.map((sig) => (
                <span key={sig} className="text-[10px] px-2 py-0.5 rounded bg-fuchsia-500/15 border border-fuchsia-400/30 text-fuchsia-200">
                  {sig}
                </span>
              ))}
            </div>
            <pre className="rounded-xl bg-[#050310] border border-white/10 p-3 text-[11px] font-mono text-emerald-200 overflow-x-auto leading-relaxed">
              {lang === 'js' ? pat.templateJs : pat.templatePy}
            </pre>
            <div className="text-[11px] space-y-1">
              <p className="text-amber-200">
                <strong>Common pitfall:</strong> {pat.pitfall}
              </p>
              <p className="text-slate-400">
                <strong className="text-slate-200">Classic problems:</strong> {pat.classicProblems.join(' · ')}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function DsaBigOTab() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-5 space-y-3 overflow-x-auto">
        <h2 className="font-headline text-base font-bold text-white">Sorting Algorithms Complexity</h2>
        <table className="w-full text-xs border-collapse min-w-[540px]">
          <thead>
            <tr className="text-left text-cyan-300 border-b border-white/10">
              <th className="py-2 pr-3">Algorithm</th>
              <th className="py-2 pr-3">Best</th>
              <th className="py-2 pr-3">Average</th>
              <th className="py-2 pr-3">Worst</th>
              <th className="py-2 pr-3">Space</th>
              <th className="py-2">Stable</th>
            </tr>
          </thead>
          <tbody>
            {BIG_O_SORTING_TABLE.map((r) => (
              <tr key={r.name} className="border-b border-white/5 text-slate-200 font-mono">
                <td className="py-2 pr-3 font-sans font-bold text-white">{r.name}</td>
                <td className="py-2 pr-3 text-emerald-300">{r.best}</td>
                <td className="py-2 pr-3">{r.avg}</td>
                <td className="py-2 pr-3 text-amber-300">{r.worst}</td>
                <td className="py-2 pr-3">{r.space}</td>
                <td className="py-2 font-sans">{r.stable}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-5 space-y-3 overflow-x-auto">
        <h2 className="font-headline text-base font-bold text-white">Core Data Structure Operations</h2>
        <table className="w-full text-xs border-collapse min-w-[580px]">
          <thead>
            <tr className="text-left text-cyan-300 border-b border-white/10">
              <th className="py-2 pr-3">Data Structure</th>
              <th className="py-2 pr-3">Access</th>
              <th className="py-2 pr-3">Search</th>
              <th className="py-2 pr-3">Insert</th>
              <th className="py-2 pr-3">Delete</th>
              <th className="py-2">Space</th>
            </tr>
          </thead>
          <tbody>
            {BIG_O_STRUCTURES_TABLE.map((r) => (
              <tr key={r.name} className="border-b border-white/5 text-slate-200 font-mono">
                <td className="py-2 pr-3 font-sans font-bold text-white">{r.name}</td>
                <td className="py-2 pr-3">{r.access}</td>
                <td className="py-2 pr-3">{r.search}</td>
                <td className="py-2 pr-3">{r.insert}</td>
                <td className="py-2 pr-3">{r.remove}</td>
                <td className="py-2">{r.space}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-5 space-y-3 overflow-x-auto">
          <h2 className="font-headline text-base font-bold text-white">Graph Algorithms (CP-Algorithms)</h2>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-left text-cyan-300 border-b border-white/10">
                <th className="py-2 pr-2">Algorithm</th>
                <th className="py-2 pr-2">Time</th>
                <th className="py-2">Space</th>
              </tr>
            </thead>
            <tbody>
              {BIG_O_GRAPH_TABLE.map((g) => (
                <tr key={g.algo} className="border-b border-white/5">
                  <td className="py-2 pr-2">
                    <p className="font-bold text-white">{g.algo}</p>
                    <p className="text-[10px] text-slate-400">{g.purpose}</p>
                  </td>
                  <td className="py-2 pr-2 font-mono text-emerald-300">{g.time}</td>
                  <td className="py-2 font-mono text-slate-300">{g.space}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-5 space-y-3">
          <h2 className="font-headline text-base font-bold text-white">Input Size → Target Complexity Rule</h2>
          <div className="space-y-2">
            {CONSTRAINT_GUIDE.map((c) => (
              <div key={c.maxN} className="rounded-xl bg-black/40 border border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-amber-300">{c.maxN}</span>
                <span className="font-mono text-cyan-200">{c.target}</span>
                <span className="text-[11px] text-slate-400 w-full">{c.typical}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Verified Web Sources */}
      <section className="space-y-3">
        <h2 className="font-headline text-lg font-extrabold text-white flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-cyan-300" /> Curated Free Web DSA Sources
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {DSA_EXTERNAL_SOURCES.map((src) => (
            <a
              key={src.name}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl border border-cyan-400/25 bg-[#0F0B29] hover:border-cyan-400 p-4 space-y-1.5 transition-all block"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase text-fuchsia-300">{src.category}</span>
                <ExternalLink className="w-3.5 h-3.5 text-cyan-300" />
              </div>
              <h3 className="font-headline text-sm font-bold text-white">{src.name}</h3>
              <p className="text-[11px] text-cyan-200 font-semibold">{src.bestFor}</p>
              <p className="text-[11px] text-slate-400 leading-relaxed">{src.description}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

export function DsaQuizAndPlansTab({
  bestQuizScore,
  onSaveQuizScore,
  onJumpToModule,
}: {
  bestQuizScore: number;
  onSaveQuizScore: (score: number, total: number) => void;
  onJumpToModule: (moduleSlug: string) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const score = DSA_QUIZ_QUESTIONS.reduce((s, q) => s + (answers[q.id] === q.answerIndex ? 1 : 0), 0);

  const submit = () => {
    setSubmitted(true);
    onSaveQuizScore(score, DSA_QUIZ_QUESTIONS.length);
  };

  return (
    <div className="space-y-6">
      {/* Study Plans */}
      <section className="space-y-3">
        <h2 className="font-headline text-lg font-extrabold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-300" /> Curated Study Plans
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {DSA_STUDY_PLANS.map((plan) => (
            <article key={plan.id} className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-4 space-y-3">
              <div>
                <p className="text-[10px] font-bold uppercase text-cyan-300">{plan.duration}</p>
                <h3 className="font-headline text-base font-bold text-white">{plan.title}</h3>
                <p className="text-[11px] text-slate-400">{plan.target}</p>
              </div>
              <div className="space-y-2">
                {plan.weeks.map((w) => (
                  <div key={w.week} className="rounded-xl bg-black/40 border border-white/10 p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-300">{w.week}</span>
                      <span className="text-[10px] text-slate-400">{w.goal}</span>
                    </div>
                    <p className="text-slate-200">{w.focus}</p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {w.moduleSlugs.map((slug) => (
                        <button
                          key={slug}
                          type="button"
                          onClick={() => onJumpToModule(slug)}
                          className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 cursor-pointer"
                        >
                          {slug} →
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Concept Quiz */}
      <section className="rounded-2xl border border-violet-400/30 bg-[#0D0722]/95 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-lg font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-300" /> DSA Concept & Complexity Quiz ({DSA_QUIZ_QUESTIONS.length} Questions)
            </h2>
            <p className="text-xs text-slate-400">Best saved score: {bestQuizScore} / {DSA_QUIZ_QUESTIONS.length}</p>
          </div>
          <div className="flex gap-2">
            {submitted ? (
              <button
                type="button"
                onClick={() => { setAnswers({}); setSubmitted(false); }}
                className="px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retry Quiz
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                className="px-4 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Submit & Check Score
              </button>
            )}
          </div>
        </div>

        {submitted && (
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/35 px-4 py-3 text-sm font-bold text-emerald-200">
            You scored {score} / {DSA_QUIZ_QUESTIONS.length} ({Math.round((score / DSA_QUIZ_QUESTIONS.length) * 100)}%)!
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {DSA_QUIZ_QUESTIONS.map((q, idx) => {
            const picked = answers[q.id];
            return (
              <article key={q.id} className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-cyan-300 uppercase">Q{idx + 1} · {q.topic}</span>
                  {submitted &&
                    (picked === q.answerIndex ? (
                      <span className="text-emerald-300 inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Correct</span>
                    ) : (
                      <span className="text-rose-300 inline-flex items-center gap-1"><XCircle className="w-3.5 h-3.5" /> Review</span>
                    ))}
                </div>
                <p className="text-xs font-semibold text-white">{q.question}</p>
                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const isPicked = picked === oi;
                    const isRight = oi === q.answerIndex;
                    const cls = submitted
                      ? isRight
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                        : isPicked
                        ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                        : 'border-white/10 bg-white/[0.02] text-slate-400'
                      : isPicked
                      ? 'border-cyan-400 bg-cyan-500/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25';
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                        className={`w-full text-left px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submitted && <p className="text-[11px] text-slate-300 pt-1 border-t border-white/10">{q.explanation}</p>}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
