import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  CheckCircle2,
  Coins,
  Database,
  HelpCircle,
  Maximize2,
  Minimize2,
  Play,
  ShieldAlert,
  Sparkles,
  User,
  XCircle,
  Zap,
} from 'lucide-react';
import type { ArenaGameDef, GameChallengeDef, GameDifficulty, GameMode } from '../types/gameArena';
import { runSafeSqlQuery } from '../lib/sqlSandbox';

interface SubmitOutcome {
  isCorrect: boolean;
  scorePercent: number;
  details: string;
  explanation?: string;
  xpAwarded: number;
  coinsAwarded: number;
  alreadyWonChallenge?: boolean;
  nextAttemptToken?: string;
  profile?: { xp: number; level: number; coins: number };
}

interface CoachMessage {
  role: 'coach' | 'student';
  level?: number;
  text: string;
}

const TIERS: GameDifficulty[] = ['Beginner', 'Intermediate', 'Advanced'];

export function GamePlayEngine({
  game,
  mode,
  attemptToken,
  playerToken,
  playerName,
  initialClearedIds,
  onBack,
  onAttemptScored,
  onAuthExpired,
}: {
  game: ArenaGameDef;
  mode: GameMode;
  attemptToken: string;
  playerToken: string;
  playerName: string;
  initialClearedIds: string[];
  onBack: () => void;
  onAttemptScored: (nextToken: string, outcome: SubmitOutcome) => void;
  onAuthExpired: () => void;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [isNativeFs, setIsNativeFs] = useState(false);

  const [selectedTier, setSelectedTier] = useState<GameDifficulty>('Beginner');
  const tierChallenges = useMemo(
    () => game.challenges.filter((c) => c.difficulty === selectedTier),
    [game.challenges, selectedTier]
  );

  const [tierRoundIdx, setTierRoundIdx] = useState(0);
  const challenge: GameChallengeDef = tierChallenges[tierRoundIdx] || game.challenges[0];

  const [clearedIds, setClearedIds] = useState<Set<string>>(() => new Set(initialClearedIds));
  const [liveXp, setLiveXp] = useState<number | null>(null);
  const [liveCoins, setLiveCoins] = useState<number | null>(null);

  const [token, setToken] = useState(attemptToken);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<SubmitOutcome | null>(null);

  // Progressive non-spoiling AI coach state (resets per round)
  const [hintLevel, setHintLevel] = useState(0);
  const [coachQuestion, setCoachQuestion] = useState('');
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([]);
  const [coachLoading, setCoachLoading] = useState(false);

  // Engine-specific interactive state
  const [buggyLine, setBuggyLine] = useState<number | null>(null);
  const [fixId, setFixId] = useState<string>('');
  const [seqOrder, setSeqOrder] = useState<string[]>(() => (challenge.sequenceItems || []).map((x) => x.id));
  const [slotMap, setSlotMap] = useState<Record<string, string[]>>({});
  const [activePaletteId, setActivePaletteId] = useState<string | null>(null);
  const [sqlText, setSqlText] = useState<string>(challenge.starterSql || 'SELECT * FROM employees');
  const [optionId, setOptionId] = useState<string>('');
  const [paramVal, setParamVal] = useState<number>(
    challenge.parameterQuestion
      ? Math.round((challenge.parameterQuestion.min + challenge.parameterQuestion.max) / 2)
      : 0
  );

  const resetForChallenge = useCallback((ch: GameChallengeDef) => {
    setOutcome(null);
    setHintLevel(0);
    setCoachMessages([]);
    setCoachQuestion('');
    setBuggyLine(null);
    setFixId('');
    setSeqOrder((ch.sequenceItems || []).map((x) => x.id));
    setSlotMap({});
    setActivePaletteId(null);
    setSqlText(ch.starterSql || 'SELECT * FROM employees');
    setOptionId('');
    setParamVal(ch.parameterQuestion ? Math.round((ch.parameterQuestion.min + ch.parameterQuestion.max) / 2) : 0);
    setStartedAt(Date.now());
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsNativeFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Automatically request browser fullscreen when entering game if permitted (fails gracefully inside iframes)
  const toggleNativeFullscreen = async () => {
    try {
      if (!document.fullscreenElement && rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Sandboxed iframe may block native fullscreen; our fixed inset-0 overlay remains full-viewport!
    }
  };

  const handleBack = () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    onBack();
  };

  const switchTier = (tier: GameDifficulty) => {
    setSelectedTier(tier);
    setTierRoundIdx(0);
    const list = game.challenges.filter((c) => c.difficulty === tier);
    if (list[0]) resetForChallenge(list[0]);
  };

  const switchRoundInTier = (idx: number) => {
    const ch = tierChallenges[idx];
    if (!ch) return;
    setTierRoundIdx(idx);
    resetForChallenge(ch);
  };

  const goNextRound = () => {
    if (tierRoundIdx + 1 < tierChallenges.length) {
      switchRoundInTier(tierRoundIdx + 1);
    } else {
      const nextTierIdx = TIERS.indexOf(selectedTier) + 1;
      if (nextTierIdx < TIERS.length) {
        switchTier(TIERS[nextTierIdx]);
      }
    }
  };

  const sqlPreview = useMemo(() => {
    if (game.engineType !== 'sql_sandbox') return null;
    return runSafeSqlQuery(sqlText, challenge.sqlTables || []);
  }, [game.engineType, sqlText, challenge.sqlTables]);

  const moveSeq = (index: number, delta: -1 | 1) => {
    setSeqOrder((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const assignToSlot = (slotId: string) => {
    if (!activePaletteId) return;
    setSlotMap((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) next[k] = next[k].filter((x) => x !== activePaletteId);
      next[slotId] = [activePaletteId];
      return next;
    });
    setActivePaletteId(null);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setOutcome(null);
    try {
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const res = await fetch('/api/games/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${playerToken}`,
          'x-devlearn-player-token': playerToken,
        },
        body: JSON.stringify({
          attemptToken: token,
          gameSlug: game.slug,
          challengeId: challenge.id,
          mode,
          durationSeconds,
          submission: {
            buggyLineIndex: buggyLine ?? undefined,
            fixId: fixId || undefined,
            sequenceOrder: game.engineType === 'sequence_builder' ? seqOrder : undefined,
            slotMap: game.engineType === 'architecture_board' ? slotMap : undefined,
            sqlQuery: game.engineType === 'sql_sandbox' ? sqlText : undefined,
            selectedOptionId: optionId || undefined,
            parameterValue: challenge.parameterQuestion ? paramVal : undefined,
          },
        }),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = (await res.json()) as SubmitOutcome & { error?: string };
      if (!res.ok) {
        setOutcome({
          isCorrect: false,
          scorePercent: 0,
          details: data.error || 'Could not validate submission.',
          xpAwarded: 0,
          coinsAwarded: 0,
        });
        return;
      }
      setOutcome(data);
      if (data.isCorrect) {
        setClearedIds((prev) => {
          const next = new Set(prev);
          next.add(challenge.id);
          return next;
        });
      }
      if (data.profile) {
        setLiveXp(data.profile.xp);
        setLiveCoins(data.profile.coins);
      }
      if (data.nextAttemptToken) {
        setToken(data.nextAttemptToken);
        onAttemptScored(data.nextAttemptToken, data);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const askCoach = async (requestType: 'hint' | 'explain' | 'example') => {
    const nextLevel = requestType === 'hint' ? Math.min(3, hintLevel + 1) : Math.max(1, hintLevel || 1);
    const userPrompt =
      coachQuestion.trim() ||
      (requestType === 'hint'
        ? `Give me progressive hint level ${nextLevel} without spoiling the full solution route.`
        : requestType === 'explain'
        ? `Explain the core concept behind "${challenge.title}" without giving the answer.`
        : `Show a tiny unrelated example similar to this task.`);

    setCoachLoading(true);
    if (coachQuestion.trim()) {
      setCoachMessages((prev) => [...prev, { role: 'student', text: coachQuestion.trim() }]);
      setCoachQuestion('');
    }
    try {
      const res = await fetch('/api/games/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameSlug: game.slug,
          challengeId: challenge.id,
          requestType,
          hintLevel: nextLevel,
          question: userPrompt,
        }),
      });
      if (res.ok) {
        const d = (await res.json()) as { reply: string; hintLevel?: number };
        setHintLevel(d.hintLevel || nextLevel);
        setCoachMessages((prev) => [
          ...prev,
          { role: 'coach', level: d.hintLevel || nextLevel, text: d.reply },
        ]);
      }
    } finally {
      setCoachLoading(false);
    }
  };

  const tierClearedCount = tierChallenges.filter((c) => clearedIds.has(c.id)).length;
  const totalClearedCount = game.challenges.filter((c) => clearedIds.has(c.id)).length;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 bg-[#05020F] flex flex-col overflow-hidden text-white"
    >
      {/* STICKY FULL-SCREEN TOP BAR WITH BACK BUTTON */}
      <header className={`shrink-0 border-b border-violet-400/35 bg-gradient-to-r ${game.accentFrom} ${game.accentTo} bg-[#0B051D] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-black/50 hover:bg-black/75 border border-white/30 text-white cursor-pointer shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200 truncate">
              {game.domain} · {mode} · Round {challenge.roundNumber ?? tierRoundIdx + 1} / {game.challenges.length}
            </p>
            <h1 className="font-headline text-sm sm:text-lg font-extrabold text-white truncate">
              {game.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/20 text-violet-100 font-semibold">
            <User className="w-3.5 h-3.5 text-fuchsia-300" /> {playerName}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-100 font-bold">
            {totalClearedCount}/{game.challenges.length} Cleared
          </span>
          {liveXp !== null && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-500/25 border border-violet-400/40 text-white font-bold">
              <Zap className="w-3.5 h-3.5 text-fuchsia-300" /> {liveXp} XP
            </span>
          )}
          {liveCoins !== null && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-100 font-bold">
              <Coins className="w-3.5 h-3.5" /> {liveCoins}
            </span>
          )}
          <button
            type="button"
            onClick={() => void toggleNativeFullscreen()}
            title={isNativeFs ? 'Exit Full Screen' : 'Enter Full Screen'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/40 hover:bg-black/65 border border-white/25 text-white font-semibold cursor-pointer"
          >
            {isNativeFs ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isNativeFs ? 'Window' : 'Full Screen'}</span>
          </button>
        </div>
      </header>

      {/* DIFFICULTY TIERS (30 / 30 / 30) & COMPACT ROUND PICKER */}
      <div className="shrink-0 bg-[#0A051A] border-b border-white/10 px-4 sm:px-6 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {TIERS.map((tier) => {
              const list = game.challenges.filter((c) => c.difficulty === tier);
              const done = list.filter((c) => clearedIds.has(c.id)).length;
              const active = tier === selectedTier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => switchTier(tier)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                    active
                      ? tier === 'Beginner'
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : tier === 'Intermediate'
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                        : 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
                      : 'bg-black/30 border-white/15 text-slate-300 hover:text-white'
                  }`}
                >
                  {tier} ({done}/{list.length})
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-slate-400 font-semibold">
            {selectedTier}: {tierClearedCount}/{tierChallenges.length} completed · +{challenge.xpReward} XP · +{challenge.coinsReward} Coins
          </span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {tierChallenges.map((c, idx) => {
            const done = clearedIds.has(c.id);
            const active = idx === tierRoundIdx;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => switchRoundInTier(idx)}
                className={`min-w-[30px] h-7 px-1.5 rounded-md text-[11px] font-bold border cursor-pointer shrink-0 transition-all ${
                  active
                    ? 'bg-white text-slate-950 border-white scale-105'
                    : done
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                    : 'bg-black/40 border-white/15 text-slate-300 hover:border-violet-400/60'
                }`}
              >
                {done && !active ? '✓' : idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN FULL-SCREEN PLAY AREA */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
        <div className="max-w-[1440px] mx-auto space-y-4">
          {game.isCyberSimulation && (
            <div className="rounded-xl border border-amber-400/45 bg-amber-950/30 p-3 flex items-center gap-2 text-xs text-amber-100">
              <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
              Safe fictional simulation for authorized defensive learning only.
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* INTERACTIVE GAME BOARD */}
            <div className="lg:col-span-8 rounded-2xl border border-violet-400/30 bg-[#100926]/95 p-5 sm:p-6 space-y-5">
              <div className="space-y-1.5 border-b border-white/10 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-violet-500/25 border border-violet-400/45 text-violet-100">
                    {selectedTier} · Round {tierRoundIdx + 1} of {tierChallenges.length}
                  </span>
                  {clearedIds.has(challenge.id) && (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-200">
                      Cleared ✓
                    </span>
                  )}
                </div>
                <h2 className="font-headline text-lg sm:text-xl font-extrabold text-white">
                  {challenge.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{challenge.briefing}</p>
              </div>

              {/* ENGINE 1: CODE DEBUG */}
              {game.engineType === 'code_debug' && (
                <div className="space-y-4">
                  <p className="text-xs font-bold text-cyan-300">Step 1: Click the buggy line below</p>
                  <div className="rounded-xl border border-white/10 bg-[#05020F] overflow-hidden font-mono text-xs">
                    {(challenge.codeLines || []).map((line, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setBuggyLine(i)}
                        className={`w-full text-left px-4 py-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                          buggyLine === i
                            ? 'bg-rose-500/25 border-l-4 border-rose-400 text-rose-100'
                            : 'hover:bg-white/[0.04] text-slate-200 border-l-4 border-transparent'
                        }`}
                      >
                        <span className="text-slate-500 w-5 select-none">{i + 1}</span>
                        <span>{line}</span>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs font-bold text-emerald-300">Step 2: Choose the clean replacement patch</p>
                  <div className="space-y-2">
                    {(challenge.fixOptions || []).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFixId(opt.id)}
                        className={`w-full text-left px-4 py-3 rounded-xl font-mono text-xs border cursor-pointer ${
                          fixId === opt.id
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                            : 'border-white/10 bg-[#08041A] text-slate-200 hover:border-violet-400/50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {challenge.testCases && (
                    <div className="rounded-xl border border-cyan-400/25 bg-cyan-950/15 p-3 space-y-1">
                      <p className="text-[10px] font-bold uppercase text-cyan-300">Verification Test Cases</p>
                      {challenge.testCases.map((tc) => (
                        <p key={tc.input} className="text-[11px] font-mono text-slate-200">
                          Input: {tc.input} → Expected: {tc.expected}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ENGINE 2: SEQUENCE BUILDER */}
              {game.engineType === 'sequence_builder' && (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-cyan-300">
                    Reorder the workflow steps from Step 1 (top) to final step (bottom):
                  </p>
                  {seqOrder.map((id, idx) => {
                    const item = (challenge.sequenceItems || []).find((x) => x.id === id);
                    if (!item) return null;
                    return (
                      <div key={id} className="rounded-xl border border-violet-400/30 bg-[#08041A] p-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-violet-500/25 border border-violet-400/40 text-xs font-bold text-white flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white">{item.label}</p>
                            <p className="text-[11px] text-slate-400">{item.detail}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => moveSeq(idx, -1)} disabled={idx === 0} className="p-1.5 rounded-lg border border-white/15 bg-white/5 text-white disabled:opacity-30 cursor-pointer" aria-label="Move up">
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => moveSeq(idx, 1)} disabled={idx === seqOrder.length - 1} className="p-1.5 rounded-lg border border-white/15 bg-white/5 text-white disabled:opacity-30 cursor-pointer" aria-label="Move down">
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ENGINE 3: ARCHITECTURE / DRAG-AND-DROP BOARD */}
              {game.engineType === 'architecture_board' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-fuchsia-300">
                      1. Select a component from the palette, then click its target slot:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(challenge.paletteItems || []).map((item) => {
                        const isUsed = Object.values(slotMap).flat().includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActivePaletteId(item.id)}
                            className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${
                              activePaletteId === item.id
                                ? 'border-fuchsia-400 bg-fuchsia-500/25 text-white scale-105'
                                : isUsed
                                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200 opacity-75'
                                : 'border-violet-400/30 bg-[#08041A] text-slate-100 hover:border-cyan-400'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {(challenge.boardSlots || []).map((slot) => {
                      const placedId = slotMap[slot.id]?.[0];
                      const placedItem = (challenge.paletteItems || []).find((p) => p.id === placedId);
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => assignToSlot(slot.id)}
                          className={`text-left rounded-xl border-2 border-dashed p-4 min-h-[84px] transition-colors cursor-pointer ${
                            placedItem
                              ? 'border-cyan-400/60 bg-cyan-950/25'
                              : activePaletteId
                              ? 'border-fuchsia-400/70 bg-fuchsia-950/20'
                              : 'border-white/20 bg-[#08041A]'
                          }`}
                        >
                          <p className="text-[10px] font-bold uppercase text-slate-400">{slot.label}</p>
                          <p className="text-xs font-bold text-white mt-1.5">
                            {placedItem ? placedItem.label : activePaletteId ? 'Click to drop selected component' : 'Empty slot'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ENGINE 4: SQL SANDBOX */}
              {game.engineType === 'sql_sandbox' && (
                <div className="space-y-4">
                  {(challenge.sqlTables || []).map((t) => (
                    <div key={t.name} className="rounded-xl border border-cyan-400/25 bg-[#060312] p-3 space-y-2 overflow-x-auto">
                      <p className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5" /> Table: {t.name}
                      </p>
                      <table className="w-full text-[11px] text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-slate-400">
                            {t.columns.map((c) => <th key={c} className="py-1 pr-4">{c}</th>)}
                          </tr>
                        </thead>
                        <tbody className="text-slate-200 font-mono">
                          {t.rows.map((r, ri) => (
                            <tr key={ri} className="border-b border-white/5">
                              {r.map((cell, ci) => <td key={ci} className="py-1 pr-4">{cell}</td>)}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white">Write Read-Only SQL Query</label>
                    <textarea
                      rows={3}
                      value={sqlText}
                      onChange={(e) => setSqlText(e.target.value)}
                      className="w-full rounded-xl border border-cyan-400/35 bg-[#05020F] p-3 text-xs font-mono text-cyan-100"
                    />
                  </div>
                  {sqlPreview && (
                    <div className="rounded-xl border border-white/10 bg-[#070415] p-3 overflow-x-auto">
                      <p className="text-[10px] font-bold uppercase text-emerald-300 mb-1.5">Live Query Output</p>
                      {sqlPreview.error ? (
                        <p className="text-xs text-rose-300">{sqlPreview.error}</p>
                      ) : (
                        <table className="w-full text-[11px] text-left border-collapse">
                          <thead>
                            <tr className="border-b border-white/10 text-slate-400">
                              {sqlPreview.columns.map((c) => <th key={c} className="py-1 pr-4">{c}</th>)}
                            </tr>
                          </thead>
                          <tbody className="text-emerald-100 font-mono">
                            {sqlPreview.rows.map((r, ri) => (
                              <tr key={ri} className="border-b border-white/5">
                                {r.map((cell, ci) => <td key={ci} className="py-1 pr-4">{cell}</td>)}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ENGINE 5: SCENARIO SIMULATOR */}
              {game.engineType === 'scenario_sim' && (
                <div className="space-y-4">
                  {challenge.metricsSnapshot && (
                    <div className="grid grid-cols-3 gap-2.5">
                      {challenge.metricsSnapshot.map((m) => (
                        <div key={m.label} className="rounded-xl border border-white/10 bg-[#070416] p-3 text-center">
                          <p className={`text-lg font-extrabold ${m.tone === 'bad' ? 'text-rose-300' : m.tone === 'warn' ? 'text-amber-300' : 'text-emerald-300'}`}>{m.value}</p>
                          <p className="text-[10px] text-slate-400">{m.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {challenge.artifactLines && (
                    <pre className="rounded-xl border border-white/10 bg-[#05020F] p-4 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {challenge.artifactLines.join('\n')}
                    </pre>
                  )}
                  <div className="space-y-2">
                    {(challenge.decisionOptions || []).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOptionId(opt.id)}
                        className={`w-full text-left rounded-xl p-3.5 border cursor-pointer transition-all ${
                          optionId === opt.id
                            ? 'border-fuchsia-400 bg-fuchsia-500/20 text-white'
                            : 'border-white/10 bg-[#08041A] text-slate-200 hover:border-violet-400/50'
                        }`}
                      >
                        <p className="text-xs font-bold">{opt.label}</p>
                        <p className="text-[11px] opacity-75 mt-0.5">{opt.detail}</p>
                      </button>
                    ))}
                  </div>
                  {challenge.parameterQuestion && (
                    <div className="rounded-xl border border-cyan-400/30 bg-cyan-950/20 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-cyan-200">{challenge.parameterQuestion.label}</span>
                        <span className="font-mono font-bold text-white">{paramVal} {challenge.parameterQuestion.unit}</span>
                      </div>
                      <input
                        type="range"
                        min={challenge.parameterQuestion.min}
                        max={challenge.parameterQuestion.max}
                        step={challenge.parameterQuestion.step}
                        value={paramVal}
                        onChange={(e) => setParamVal(Number(e.target.value))}
                        className="w-full accent-cyan-400"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* ACTION BAR */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  disabled={coachLoading}
                  onClick={() => void askCoach('hint')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-amber-400/40 bg-amber-500/15 text-amber-100 cursor-pointer disabled:opacity-50"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {hintLevel === 0
                    ? 'Ask Hint 1/3 (No Spoilers)'
                    : hintLevel < 3
                    ? `Unlock Hint ${hintLevel + 1}/3`
                    : 'Review Guidance (3/3)'}
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmit()}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" /> {submitting ? 'Verifying...' : 'Verify & Claim XP'}
                  </button>
                  {outcome?.isCorrect && (
                    <button
                      type="button"
                      onClick={goNextRound}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    >
                      Next Round <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {outcome && (
                <div className={`rounded-xl border p-4 space-y-1.5 ${outcome.isCorrect ? 'border-emerald-400/50 bg-emerald-950/35' : 'border-rose-400/45 bg-rose-950/30'}`}>
                  <p className="text-xs font-bold flex items-center gap-1.5 text-white">
                    {outcome.isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                    {outcome.details} ({outcome.scorePercent}%)
                    {outcome.isCorrect && (
                      <span className="ml-auto text-amber-200">+{outcome.xpAwarded} XP · +{outcome.coinsAwarded} Coins</span>
                    )}
                  </p>
                  {outcome.explanation && (
                    <p className="text-xs text-emerald-100 leading-relaxed">{outcome.explanation}</p>
                  )}
                </div>
              )}
            </div>

            {/* PROGRESSIVE NON-SPOILING AI GAME ASSISTANT SIDEBAR */}
            <aside className="lg:col-span-4 rounded-2xl border border-fuchsia-400/35 bg-[#12092E]/95 p-5 flex flex-col gap-3 lg:sticky lg:top-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-fuchsia-300" />
                  <div>
                    <h3 className="font-headline text-sm font-bold text-white">AI Game Coach</h3>
                    <p className="text-[11px] text-slate-400">Step-by-step hints — never spoils the route</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200">
                  Hint {hintLevel}/3
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={coachLoading} onClick={() => void askCoach('hint')} className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-500/15 border border-amber-400/35 text-amber-100 cursor-pointer disabled:opacity-50">
                  {hintLevel < 3 ? `Get Hint ${hintLevel + 1}` : 'Hint 3'}
                </button>
                <button type="button" disabled={coachLoading} onClick={() => void askCoach('explain')} className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-cyan-500/15 border border-cyan-400/35 text-cyan-100 cursor-pointer disabled:opacity-50">
                  Explain Concept
                </button>
                <button type="button" disabled={coachLoading} onClick={() => void askCoach('example')} className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-violet-500/15 border border-violet-400/35 text-violet-100 cursor-pointer disabled:opacity-50">
                  Mini Analogy
                </button>
              </div>

              <div className="min-h-[140px] max-h-[280px] overflow-y-auto space-y-2 pr-1">
                {coachMessages.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#08041A] p-3 text-xs text-slate-400 leading-relaxed">
                    Stuck on a tough round? Ask for <strong className="text-amber-200">Hint 1</strong> for a gentle nudge — I won&apos;t reveal the full solution route so you master the skill yourself!
                  </div>
                ) : (
                  coachMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`rounded-xl border p-3 text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'student'
                          ? 'bg-cyan-950/35 border-cyan-400/30 text-cyan-100 ml-4'
                          : 'bg-[#08041A] border-fuchsia-400/35 text-slate-100 mr-2'
                      }`}
                    >
                      {msg.role === 'coach' && msg.level && (
                        <p className="text-[10px] font-bold uppercase text-amber-300 mb-1">
                          Coach Hint Level {msg.level}/3
                        </p>
                      )}
                      {msg.text}
                    </div>
                  ))
                )}
              </div>

              <textarea
                rows={2}
                value={coachQuestion}
                onChange={(e) => setCoachQuestion(e.target.value)}
                placeholder="Ask what concept applies here..."
                className="w-full rounded-xl border border-white/15 bg-[#070416] p-2.5 text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="button"
                disabled={coachLoading}
                onClick={() => void askCoach('hint')}
                className="w-full py-2 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" /> {coachLoading ? 'Thinking...' : 'Ask Next Hint'}
              </button>

              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-cyan-300">Skills Practiced</p>
                <div className="flex flex-wrap gap-1">
                  {game.skillsTaught.map((sk) => (
                    <span key={sk} className="text-[10px] px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-violet-100">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
