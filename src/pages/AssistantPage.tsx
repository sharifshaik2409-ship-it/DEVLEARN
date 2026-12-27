import React, { useState } from 'react';
import { Send, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { VideoLanguage } from '../types';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  disclaimer?: string;
}

const STARTERS = [
  'I want to become an AI Engineer. I know basic Python.',
  'Compare Data Analyst vs Data Scientist for a final-year student.',
  'Give me a 4-week study plan for SQL Joins and Power BI.',
  'Suggest 2 strong portfolio projects for a Frontend Developer fresher.',
];

export function AssistantPage({ queryString }: { queryString?: string }) {
  const { preferredLanguage, setPreferredLanguage, profile, progressMap, getIdToken, logActivity } = useApp();
  const [language, setLanguage] = useState<VideoLanguage>(preferredLanguage);
  const [input, setInput] = useState(() => new URLSearchParams(queryString || '').get('prompt') || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [previousInteractionId, setPreviousInteractionId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;
    setError(null);
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content }]);
    setLoading(true);

    try {
      const token = await getIdToken();
      const completedSkills = Object.values(progressMap)
        .filter((p) => p.status === 'completed')
        .map((p) => p.skillTitle);

      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: content,
          language,
          previousInteractionId,
          studentContext: {
            selectedCareers: profile?.selectedCareers || [],
            completedSkills,
            level: completedSkills.length > 5 ? 'Intermediate' : 'Beginner',
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Assistant request failed.');
      setPreviousInteractionId(data.interactionId);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply, disclaimer: data.disclaimer },
      ]);
      logActivity('ai_query', `Asked DEVPATH AI: ${content.slice(0, 60)}`, '/assistant');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach DEVPATH AI right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col min-h-[calc(100vh-8rem)]">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-light-secondary dark:text-dark-secondary" />
            DEVPATH AI Career Assistant
          </h1>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Gemini-powered study mentor · AI responses are distinguished from verified official docs and YouTube API results.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-light-surface-container dark:bg-dark-surface-container rounded-lg">
            {(['English', 'Hindi', 'Telugu'] as VideoLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  setLanguage(lang);
                  setPreferredLanguage(lang);
                }}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  language === lang
                    ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setPreviousInteractionId(undefined);
              }}
              className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
              aria-label="Clear chat history"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 py-6 space-y-5 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="py-8">
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4">
              Ask about choosing a career, explaining a roadmap skill, planning your semester, or preparing for interviews in {language}.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="text-left p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-slate-800 dark:text-slate-200'
                }`}
              >
                {m.content}
                {m.disclaimer && (
                  <p className="mt-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {m.disclaimer}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
        {loading && (
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Thinking in {language}...</p>
        )}
        {error && (
          <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask DEVPATH AI in ${language}...`}
          className="flex-1 px-4 py-2.5 text-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
