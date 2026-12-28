import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { devlearnFetch } from '../lib/studentClient';
import type {
  AcceleratorProject,
  ProjectMentorMessage,
  ProjectStageKey,
} from '../types/projectAccelerator';

const QUICK_PROMPTS = [
  'Explain the core concept behind this stage simply',
  'Suggest the cleanest folder & module architecture',
  'Walk me through implementing the next step (explain why)',
  'Give me 3 tough viva questions for this project',
  'Help me outline a recruiter-ready README for this build',
  'What common bugs or edge cases should I test first?',
];

export function ProjectMentorPanel({
  project,
  stageKey,
  missingSkills,
  getIdToken,
  studentName,
}: {
  project: AcceleratorProject;
  stageKey: ProjectStageKey;
  missingSkills: string[];
  getIdToken: () => Promise<string | null>;
  studentName: string;
}) {
  const [messages, setMessages] = useState<ProjectMentorMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeStage = project.stages.find((s) => s.stageKey === stageKey) || project.stages[0];

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setError('');
      try {
        const token = await getIdToken();
        const res = await devlearnFetch(`/api/projects/ai-mentor/${encodeURIComponent(project.id)}`, {
          idToken: token,
          studentName,
        });
        if (!res.ok) throw new Error('Unable to load conversation history.');
        const data = (await res.json()) as { messages?: ProjectMentorMessage[] };
        if (active) setMessages(Array.isArray(data.messages) ? data.messages : []);
      } catch {
        if (active) setMessages([]);
      } finally {
        if (active) setHistoryLoading(false);
      }
    };
    void loadHistory();
    return () => {
      active = false;
    };
  }, [project.id, getIdToken, studentName]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, loading]);

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;
    setError('');
    setInput('');
    setLoading(true);

    const optimistic: ProjectMentorMessage = {
      id: `tmp_${Date.now()}`,
      projectId: project.id,
      stageKey,
      role: 'user',
      content: clean,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/projects/ai-mentor', {
        method: 'POST',
        idToken: token,
        studentName,
        body: JSON.stringify({
          projectId: project.id,
          stageKey,
          message: clean,
          missingSkills,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        userMessage?: ProjectMentorMessage;
        assistantMessage?: ProjectMentorMessage;
      };
      if (!res.ok) {
        setError(data.error || 'AI Mentor could not respond right now.');
        if (data.userMessage) {
          setMessages((prev) => [...prev.filter((m) => m.id !== optimistic.id), data.userMessage!]);
        }
        return;
      }
      setMessages((prev) => {
        const cleaned = prev.filter((m) => m.id !== optimistic.id);
        if (data.userMessage) cleaned.push(data.userMessage);
        if (data.assistantMessage) cleaned.push(data.assistantMessage);
        return cleaned;
      });
    } catch {
      setError('Network error reaching AI Mentor. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-violet-400/35 bg-[#0E0826]/95 overflow-hidden flex flex-col min-h-[540px]">
      {/* Header */}
      <div className="px-5 py-4 border-b border-violet-400/20 bg-gradient-to-r from-violet-950/80 via-[#150C35] to-fuchsia-950/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-violet-600 inline-flex items-center justify-center text-white shadow-[0_0_20px_-4px_rgba(217,70,239,0.8)]">
            <Bot className="w-5 h-5" />
          </span>
          <div>
            <h4 className="font-headline text-sm font-bold text-white">AI Project Mentor</h4>
            <p className="text-[11px] text-violet-200/85">
              Scoped to <strong className="text-white">{project.title}</strong> · Stage {activeStage.stageNumber}: {activeStage.title}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-cyan-400/35 bg-cyan-500/10 text-cyan-200">
          Learn by understanding
        </span>
      </div>

      {/* Starter prompts */}
      <div className="px-4 py-3 border-b border-white/10 bg-white/[0.02] flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            disabled={loading}
            onClick={() => void sendPrompt(qp)}
            className="text-[11px] px-2.5 py-1.5 rounded-lg border border-violet-400/25 bg-[#150E36] text-violet-100 hover:border-fuchsia-400/60 hover:bg-violet-500/20 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3 h-3 inline mr-1 text-fuchsia-300" />
            {qp}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[400px]">
        {historyLoading ? (
          <p className="text-xs text-slate-400">Loading your project mentor history...</p>
        ) : messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-violet-400/30 bg-white/[0.02] p-5 text-center space-y-2">
            <Bot className="w-7 h-7 text-fuchsia-300 mx-auto" />
            <p className="text-sm font-semibold text-white">Ask anything about building {project.title}</p>
            <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
              This mentor stays focused on your active project and current stage ({activeStage.title}). It explains concepts and reasoning first rather than encouraging blind copy-pasting.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <span className="w-7 h-7 rounded-lg bg-violet-600/35 border border-violet-400/40 inline-flex items-center justify-center shrink-0 text-violet-200 mt-0.5">
                  <Bot className="w-4 h-4" />
                </span>
              )}
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white'
                    : 'bg-[#171038] border border-violet-400/25 text-slate-100'
                }`}
              >
                {msg.content}
              </div>
              {msg.role === 'user' && (
                <span className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 inline-flex items-center justify-center shrink-0 text-white mt-0.5">
                  <User className="w-4 h-4" />
                </span>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-violet-200">
            <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-pulse" />
            Mentor is preparing stage-specific guidance...
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="mx-4 mb-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-100">
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="p-4 border-t border-violet-400/20 bg-[#0A061C] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about ${activeStage.title} for ${project.title}...`}
          className="flex-1 rounded-xl border border-violet-400/30 bg-[#140D33] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-fuchsia-400"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          Ask
        </button>
      </form>
      <p className="px-4 pb-3 text-[11px] text-slate-400 bg-[#0A061C]">
        AI-generated learning support only. Always verify documentation, test edge cases yourself, and never expect guaranteed placement outcomes.
      </p>
    </div>
  );
}
