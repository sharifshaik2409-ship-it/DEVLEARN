import React, { useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { GAME_DOMAINS, type GameDomain } from '../types/gameArena';

export function GameAdminManager({
  games,
  getAdminToken,
  onChanged,
  onNotify,
}: {
  games: Array<{ slug: string; title: string; domain: string; baseXp: number; isPublished: boolean }>;
  getAdminToken: () => Promise<string | null>;
  onChanged: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState<GameDomain>('Software Engineering');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [skills, setSkills] = useState('Problem Solving, Architecture');
  const [baseXp, setBaseXp] = useState(70);
  const [challengeTitle, setChallengeTitle] = useState('');
  const [briefing, setBriefing] = useState('');
  const [hint, setHint] = useState('');
  const [explanation, setExplanation] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [correctOptionId, setCorrectOptionId] = useState<'optA' | 'optB' | 'optC'>('optB');

  const togglePublish = async (slug: string, isPublished: boolean) => {
    const token = await getAdminToken();
    if (!token) {
      onNotify('Sign in as Administrator (datasciencecity23@gmail.com) to manage games.', 'error');
      return;
    }
    const res = await fetch(`/api/admin/games/${encodeURIComponent(slug)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isPublished: !isPublished }),
    });
    if (res.ok) {
      onNotify('Game visibility updated.', 'success');
      await onChanged();
    } else {
      onNotify('Admin authorization failed.', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = await getAdminToken();
    if (!token) {
      onNotify('Admin sign-in required.', 'error');
      return;
    }
    const res = await fetch('/api/admin/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title,
        domain,
        engineType: 'scenario_sim',
        tagline,
        description,
        skillsTaught: skills.split(',').map((s) => s.trim()).filter(Boolean),
        baseXp: Number(baseXp),
        challengeTitle,
        briefing,
        hint,
        explanation,
        optionA,
        optionB,
        optionC,
        correctOptionId,
      }),
    });
    if (res.ok) {
      onNotify('New game published to Arena!', 'success');
      setTitle('');
      setTagline('');
      setDescription('');
      setChallengeTitle('');
      setBriefing('');
      setHint('');
      setExplanation('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
      await onChanged();
    } else {
      const err = (await res.json()) as { error?: string };
      onNotify(err.error || 'Could not create game.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-violet-400/30 bg-[#100926]/95 p-5 space-y-3">
        <h3 className="font-headline text-base font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-fuchsia-300" /> Admin Game Catalog ({games.length} Games)
        </h3>
        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
          {games.map((g) => (
            <div key={g.slug} className="rounded-xl border border-white/10 bg-[#08041A] px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-bold text-white truncate">{g.title}</p>
                <p className="text-[10px] text-slate-400">{g.domain} · {g.baseXp} XP</p>
              </div>
              <button
                type="button"
                onClick={() => void togglePublish(g.slug, g.isPublished)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                  g.isPublished
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-500/40 bg-slate-500/15 text-slate-300'
                }`}
              >
                {g.isPublished ? 'Published' : 'Unpublished'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={(e) => void handleCreate(e)} className="rounded-2xl border border-violet-400/30 bg-[#100926]/95 p-5 space-y-3">
        <h4 className="font-headline text-sm font-bold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-cyan-300" /> Add New Playable Arena Game
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Game title" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <select value={domain} onChange={(e) => setDomain(e.target.value as GameDomain)} className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white">
            {GAME_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input required value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Short tagline" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input type="number" min={20} max={300} value={baseXp} onChange={(e) => setBaseXp(Number(e.target.value))} placeholder="XP Reward" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Full game description" className="md:col-span-2 rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Skills (comma separated)" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={challengeTitle} onChange={(e) => setChallengeTitle(e.target.value)} placeholder="First challenge title" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={briefing} onChange={(e) => setBriefing(e.target.value)} placeholder="Scenario briefing" className="md:col-span-2 rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Hint (without spoiling)" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Post-solve explanation" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={optionA} onChange={(e) => setOptionA(e.target.value)} placeholder="Option A" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={optionB} onChange={(e) => setOptionB(e.target.value)} placeholder="Option B" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <input required value={optionC} onChange={(e) => setOptionC(e.target.value)} placeholder="Option C" className="rounded-lg border border-violet-400/30 bg-[#08041A] px-3 py-2 text-white" />
          <select value={correctOptionId} onChange={(e) => setCorrectOptionId(e.target.value as 'optA' | 'optB' | 'optC')} className="rounded-lg border border-emerald-400/35 bg-[#08041A] px-3 py-2 text-white">
            <option value="optA">Correct: Option A</option>
            <option value="optB">Correct: Option B</option>
            <option value="optC">Correct: Option C</option>
          </select>
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer">
          Publish New Game
        </button>
      </form>
    </div>
  );
}
