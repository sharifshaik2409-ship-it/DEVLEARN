import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { InterviewSessionRecord } from '../types/interviewStudio';

export function InterviewReportView({
  session,
  onBack,
  onRestartSimilar,
  onDelete,
  onNavigate,
}: {
  session: InterviewSessionRecord;
  onBack: () => void;
  onRestartSimilar: () => void;
  onDelete: () => Promise<void>;
  onNavigate: (route: string) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const report = session.report;

  const downloadReport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify({ session: { id: session.id, config: session.config, startedAt: session.startedAt }, report }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devlearn-interview-report-${session.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!report) {
    return (
      <div className="rounded-2xl border border-violet-400/30 bg-[#110A2B]/90 p-8 text-center space-y-3">
        <p className="text-base font-bold text-white">No completed answers were recorded for this session.</p>
        <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer">
          Back to Interview Studio
        </button>
      </div>
    );
  }

  const accuracyFallback = Math.round((report.technicalScore + report.conceptualScore) / 2);
  const confidenceFallback = Math.round((report.communicationScore + report.behavioralScore) / 2);

  const scoreTiles = [
    { label: 'Overall Score', value: report.overallScore, tone: 'text-fuchsia-300' },
    { label: 'Technical', value: report.technicalScore, tone: 'text-cyan-300' },
    { label: 'Communication', value: report.communicationScore, tone: 'text-emerald-300' },
    { label: 'Confidence', value: report.confidenceScore ?? confidenceFallback, tone: 'text-lime-300' },
    { label: 'Accuracy', value: report.accuracyScore ?? accuracyFallback, tone: 'text-teal-300' },
    { label: 'Problem Solving', value: report.problemSolvingScore, tone: 'text-violet-300' },
    { label: 'Conceptual', value: report.conceptualScore, tone: 'text-amber-300' },
    { label: 'Project & Practical', value: report.projectScore, tone: 'text-sky-300' },
    { label: 'Behavioral / STAR', value: report.behavioralScore, tone: 'text-pink-300' },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-violet-400/35 bg-gradient-to-br from-[#1B0E4A] via-[#11092E] to-[#081229] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border border-white/20 bg-black/30 text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </button>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={downloadReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-cyan-400/40 bg-cyan-500/15 text-cyan-100 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download Report
            </button>
            <button
              type="button"
              onClick={onRestartSimilar}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-violet-400/40 bg-violet-500/20 text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restart Similar
            </button>
            <button
              type="button"
              onClick={() => void onDelete()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-rose-400/40 bg-rose-500/15 text-rose-200 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
            Interview Performance Report · {session.config.category}
          </p>
          <h2 className="font-headline text-2xl font-extrabold text-white mt-1">
            {session.config.roleName} — {Math.floor(report.durationSeconds / 60)}m {report.durationSeconds % 60}s
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Questions answered: <strong>{report.questionsAnswered}</strong> / {report.questionsAsked} · Suggested next difficulty: <strong className="text-emerald-300">{report.nextDifficulty}</strong>
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-2.5">
          {scoreTiles.map((s) => (
            <div key={s.label} className="rounded-xl border border-white/10 bg-black/30 p-3 text-center">
              <p className={`font-headline text-2xl font-extrabold ${s.tone}`}>{s.value}%</p>
              <p className="text-[10px] text-slate-300 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-300 bg-black/30 border border-white/10 rounded-xl p-3">
          <strong>How scores are calculated:</strong> {report.scoringFormula} <em>{report.disclaimer}</em>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-emerald-400/30 bg-[#0D102A]/95 p-5 space-y-2">
          <h3 className="font-headline text-sm font-bold text-emerald-300">Evidence-Backed Strengths</h3>
          {report.strengths.map((s) => (
            <p key={s} className="text-xs text-slate-200 flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /> {s}
            </p>
          ))}
        </div>
        <div className="rounded-2xl border border-amber-400/30 bg-[#140E2A]/95 p-5 space-y-2">
          <h3 className="font-headline text-sm font-bold text-amber-300">Priority Improvement Areas</h3>
          {report.improvementAreas.map((s) => (
            <p key={s} className="text-xs text-slate-200 flex items-start gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" /> {s}
            </p>
          ))}
        </div>
      </div>

      {/* Question-by-Question Review */}
      <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-5 space-y-3">
        <h3 className="font-headline text-base font-bold text-white">Question-by-Question Review & Transcripts</h3>
        <div className="space-y-2">
          {report.questionReviews.map((qr, idx) => (
            <div key={qr.turnNumber} className="rounded-xl border border-white/10 bg-[#08041A] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left text-xs font-semibold text-white cursor-pointer"
              >
                <span className="truncate">
                  Q{qr.turnNumber} [{qr.stageKey.toUpperCase()}] — {qr.questionText}
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 rounded bg-violet-500/20 text-cyan-200">{qr.score}% · {qr.relevanceLabel}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`} />
                </span>
              </button>
              {openIdx === idx && (
                <div className="px-4 pb-4 pt-2 border-t border-white/5 space-y-2.5 text-xs">
                  <div className="rounded-lg bg-white/[0.03] border border-white/10 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Your Transcript</p>
                    <p className="text-slate-100 leading-relaxed">{qr.answerTranscript}</p>
                  </div>
                  <p className="text-emerald-200"><strong>Strengths:</strong> {qr.strengths.join(' ')}</p>
                  {qr.missingConcepts.length > 0 && (
                    <p className="text-amber-200"><strong>Missing Concepts:</strong> {qr.missingConcepts.join(', ')}</p>
                  )}
                  <p className="text-cyan-200"><strong>Suggested Improved Approach:</strong> {qr.suggestedImprovement}</p>
                  {qr.starBreakdown && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {Object.entries(qr.starBreakdown).map(([k, v]) => (
                        <span key={k} className="px-2 py-0.5 rounded bg-fuchsia-500/15 border border-fuchsia-400/30 text-[10px] uppercase text-fuchsia-100">
                          {k}: {v}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-cyan-400/25 bg-[#0C0A28]/95 p-5 space-y-2.5">
          <h4 className="font-headline text-sm font-bold text-white">Recommended Courses & Revision</h4>
          <div className="flex flex-wrap gap-1.5 pb-1">
            {report.topicsToRevise.map((t) => (
              <span key={t} className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-100">{t}</span>
            ))}
          </div>
          {report.recommendedCourses.map((c) => (
            <button
              key={c.route}
              type="button"
              onClick={() => onNavigate(c.route)}
              className="w-full text-left px-3 py-2 rounded-xl border border-white/10 bg-white/[0.03] hover:border-cyan-400/50 text-xs text-cyan-200 flex items-center justify-between cursor-pointer"
            >
              {c.label} <ExternalLink className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
        <div className="rounded-2xl border border-emerald-400/25 bg-[#0C1028]/95 p-5 space-y-2.5">
          <h4 className="font-headline text-sm font-bold text-white">Recommended Projects to Build</h4>
          {report.recommendedProjects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onNavigate(p.route)}
              className="w-full text-left px-3 py-2 rounded-xl border border-white/10 bg-white/[0.03] hover:border-emerald-400/50 text-xs text-emerald-200 flex items-center justify-between cursor-pointer"
            >
              {p.title} <ExternalLink className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
