import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CircleSlash,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import type { UnifiedMcqItem } from '../../lib/mcqQuality';

type FilterKind = 'all' | 'correct' | 'incorrect' | 'unanswered';
const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function VisualAnswerReview({
  title,
  questions,
  selectedAnswers,
  onClose,
}: {
  title: string;
  questions: UnifiedMcqItem[];
  selectedAnswers: Record<string, number>;
  onClose: () => void;
}) {
  const [filter, setFilter] = useState<FilterKind>('all');
  const [activeIdx, setActiveIdx] = useState(0);

  const classified = useMemo(
    () =>
      questions.map((q, idx) => {
        const picked = selectedAnswers[q.id];
        const status: Exclude<FilterKind, 'all'> =
          typeof picked !== 'number'
            ? 'unanswered'
            : picked === q.correctIndex
            ? 'correct'
            : 'incorrect';
        return { q, idx, picked, status };
      }),
    [questions, selectedAnswers]
  );

  const counts = useMemo(
    () => ({
      all: classified.length,
      correct: classified.filter((x) => x.status === 'correct').length,
      incorrect: classified.filter((x) => x.status === 'incorrect').length,
      unanswered: classified.filter((x) => x.status === 'unanswered').length,
    }),
    [classified]
  );

  const visibleList = useMemo(
    () => (filter === 'all' ? classified : classified.filter((x) => x.status === filter)),
    [classified, filter]
  );

  const current = classified[activeIdx] || visibleList[0] || classified[0];
  if (!current) return null;

  const isCorrect = current.status === 'correct';
  const isUnanswered = current.status === 'unanswered';

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-cyan-400/40 bg-gradient-to-br from-[#130A30] via-[#0B0622] to-[#081A2E] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-white/20 bg-white/5 text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Score Summary
          </button>
          <span className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
            Visual Answer Explanation Mode
          </span>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">{title}</h2>

        {/* Filter Chips */}
        <div className="flex flex-wrap gap-2">
          {([
            ['all', `All (${counts.all})`, 'border-violet-400/40 bg-violet-500/15 text-violet-100'],
            ['correct', `Correct (${counts.correct})`, 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'],
            ['incorrect', `Incorrect (${counts.incorrect})`, 'border-rose-400/40 bg-rose-500/15 text-rose-200'],
            ['unanswered', `Unanswered (${counts.unanswered})`, 'border-slate-400/40 bg-slate-500/15 text-slate-200'],
          ] as Array<[FilterKind, string, string]>).map(([key, label, tone]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setFilter(key);
                const first = key === 'all' ? classified[0] : classified.find((x) => x.status === key);
                if (first) setActiveIdx(first.idx);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                filter === key ? tone : 'border-white/10 bg-white/[0.03] text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Jump-to-Question Color Grid */}
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1">
          {visibleList.map((item) => (
            <button
              key={item.q.id}
              type="button"
              onClick={() => setActiveIdx(item.idx)}
              className={`w-8 h-8 rounded-lg text-[11px] font-mono font-bold border cursor-pointer transition-transform ${
                item.idx === activeIdx ? 'ring-2 ring-cyan-300 scale-105' : ''
              } ${
                item.status === 'correct'
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                  : item.status === 'incorrect'
                  ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              {item.idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Detailed Question Explanation Card */}
      <div className="rounded-3xl border border-violet-400/35 bg-[#100926] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-cyan-300">Q{current.idx + 1} / {questions.length}</span>
            <span className="px-2 py-0.5 rounded bg-violet-500/20 border border-violet-400/35 text-violet-100">
              {current.q.topic}
            </span>
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/15 text-slate-300">
              {current.q.subtopic} · {current.q.difficulty}
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              isCorrect
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : isUnanswered
                ? 'border-slate-400/50 bg-slate-500/20 text-slate-200'
                : 'border-rose-400/60 bg-rose-500/20 text-rose-200'
            }`}
          >
            {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : isUnanswered ? <CircleSlash className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
            {isCorrect ? 'Correct' : isUnanswered ? 'Unanswered' : 'Incorrect'}
          </span>
        </div>

        <h3 className="text-base sm:text-lg font-bold text-white leading-relaxed">{current.q.question}</h3>

        {/* Options Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {current.q.options.map((opt, oi) => {
            const isRight = oi === current.q.correctIndex;
            const isUserPick = oi === current.picked;
            const tone = isRight
              ? 'border-emerald-400/70 bg-emerald-950/35 text-emerald-100'
              : isUserPick && !isRight
              ? 'border-rose-400/70 bg-rose-950/35 text-rose-100'
              : 'border-white/10 bg-[#08041A] text-slate-300';
            return (
              <div key={oi} className={`rounded-xl border p-3.5 space-y-1 ${tone}`}>
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span>{LETTERS[oi]}. {opt}</span>
                  {isRight && <span className="text-[10px] uppercase text-emerald-300 shrink-0">Correct Key</span>}
                  {isUserPick && !isRight && <span className="text-[10px] uppercase text-rose-300 shrink-0">Your Pick</span>}
                </div>
                {current.q.wrongOptionNotes?.[oi] && (
                  <p className="text-[11px] opacity-80 leading-snug">{current.q.wrongOptionNotes[oi]}</p>
                )}
              </div>
            );
          })}
        </div>

        {/* Formula / Grammar Rule / Concept Highlight */}
        {current.q.formulaOrRule && (
          <div className="rounded-2xl border border-cyan-400/40 bg-cyan-950/25 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-1">
              Key Formula / Grammar Rule / Concept
            </p>
            <p className="text-sm font-mono font-semibold text-cyan-100">{current.q.formulaOrRule}</p>
          </div>
        )}

        {/* Corrected Sentence (for Verbal items) */}
        {current.q.correctedText && (
          <div className="rounded-2xl border border-emerald-400/40 bg-emerald-950/25 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
              Corrected / Standard Form
            </p>
            <p className="text-sm font-semibold text-emerald-100">{current.q.correctedText}</p>
          </div>
        )}

        {/* Step-by-Step Visual Breakdown */}
        <div className="rounded-2xl border border-violet-400/30 bg-[#08041A] p-4 space-y-3">
          <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4" /> Step-by-Step Visual Explanation
          </p>
          <p className="text-xs text-slate-200 leading-relaxed">
            <strong>Why {LETTERS[current.q.correctIndex]} is correct:</strong> {current.q.explanation}
          </p>
          {!isCorrect && (
            <p className="text-xs text-rose-200 leading-relaxed">
              <strong>{isUnanswered ? 'Skipped Note:' : 'Mistake Diagnosis:'}</strong>{' '}
              {isUnanswered
                ? 'This question was left unanswered. Practice scanning the formula/rule box above first under timed pressure.'
                : `You selected ${LETTERS[current.picked!]} ("${current.q.options[current.picked!]}"), which misses the core rule shown below.`}
            </p>
          )}
          <ol className="space-y-2 pt-1">
            {current.q.solutionSteps.map((step, si) => (
              <li key={si} className="flex items-start gap-2.5 text-xs text-slate-100">
                <span className="w-5 h-5 rounded-full bg-fuchsia-500/25 border border-fuchsia-400/50 text-fuchsia-200 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {si + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Prev / Next Controls */}
        <div className="flex justify-between pt-1">
          <button
            type="button"
            disabled={current.idx === 0}
            onClick={() => setActiveIdx((prev) => Math.max(0, prev - 1))}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-white/20 bg-white/5 text-white cursor-pointer disabled:opacity-40"
          >
            ← Previous
          </button>
          <button
            type="button"
            disabled={current.idx >= questions.length - 1}
            onClick={() => setActiveIdx((prev) => Math.min(questions.length - 1, prev + 1))}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer disabled:opacity-40"
          >
            Next Question →
          </button>
        </div>
      </div>
    </div>
  );
}
