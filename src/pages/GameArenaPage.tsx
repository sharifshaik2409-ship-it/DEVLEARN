import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Coins,
  Flame,
  Gamepad2,
  LogIn,
  LogOut,
  Play,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ARENA_ACHIEVEMENTS,
  GAME_DOMAINS,
  type ArenaAttemptRecord,
  type ArenaGameDef,
  type ArenaPlayerProfile,
  type GameDomain,
  type GameEngineType,
  type GameLeaderboardEntry,
  type GameMode,
} from '../types/gameArena';
import { GamePlayEngine } from '../components/GamePlayEngine';
import { GameAdminManager } from '../components/GameAdminManager';
import { GameAuthModal } from '../components/GameAuthModal';

interface GameSummary {
  slug: string;
  number: number;
  title: string;
  domain: GameDomain;
  engineType: GameEngineType;
  tagline: string;
  description: string;
  skillsTaught: string[];
  baseXp: number;
  baseCoins: number;
  isPublished: boolean;
  isCyberSimulation?: boolean;
  accentFrom: string;
  accentTo: string;
  challengeCount: number;
  totalRounds?: number;
  beginnerCount?: number;
  intermediateCount?: number;
  advancedCount?: number;
}

interface ArenaOverview {
  authenticatedPlayer: { playerId: string; displayName: string } | null;
  profile: ArenaPlayerProfile | null;
  analytics: {
    totalAttempts: number;
    accuracy: number;
    gamesCompleted: number;
    roundsCleared: number;
    totalRoundsAllGames: number;
    totalAvailableGames: number;
  };
  onlineCount: number;
  dailyChallenge: { date: string; gameSlug: string; gameTitle?: string; domain?: string; difficulty: string; bonusXp: number };
  leaderboard: GameLeaderboardEntry[];
  recentAttempts: ArenaAttemptRecord[];
  games: GameSummary[];
  allGamesAdmin?: GameSummary[];
}

type ArenaTab = 'arena' | 'leaderboard' | 'analytics' | 'achievements' | 'admin' | 'play';

const ENGINE_LABELS: Record<GameEngineType, string> = {
  sql_sandbox: 'Live SQL Sandbox',
  sequence_builder: 'Pipeline Sequencer',
  architecture_board: 'Drag & Drop Board',
  code_debug: 'Interactive Debugger',
  scenario_sim: 'Decision Simulator',
};

export function GameArenaPage() {
  const { navigate, user, getIdToken, showToast } = useApp();

  // Player session kept strictly in React memory (never localStorage)
  const [playerToken, setPlayerToken] = useState<string | null>(null);
  const [player, setPlayer] = useState<{ playerId: string; displayName: string } | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const pendingLaunchRef = useRef<{ slug: string; mode?: GameMode; title?: string } | null>(null);

  const [tab, setTab] = useState<ArenaTab>('arena');
  const [overview, setOverview] = useState<ArenaOverview | null>(null);
  const [liveLeaderboard, setLiveLeaderboard] = useState<GameLeaderboardEntry[]>([]);
  const [liveOnlineCount, setLiveOnlineCount] = useState(0);
  const [sseConnected, setSseConnected] = useState(false);
  const [lastLiveEvent, setLastLiveEvent] = useState<string | null>(null);

  const [domainFilter, setDomainFilter] = useState<'All' | GameDomain>('All');
  const [search, setSearch] = useState('');
  const [selectedMode, setSelectedMode] = useState<GameMode>('Career Mission');
  const [activeGame, setActiveGame] = useState<{
    game: ArenaGameDef;
    attemptToken: string;
    clearedChallengeIds: string[];
    mode: GameMode;
  } | null>(null);
  const [loadingGame, setLoadingGame] = useState(false);

  const loadOverview = useCallback(async (tokenOverride?: string | null) => {
    try {
      const tok = tokenOverride !== undefined ? tokenOverride : playerToken;
      const headers: Record<string, string> = {};
      if (tok) {
        headers.Authorization = `Bearer ${tok}`;
        headers['x-devlearn-player-token'] = tok;
      } else {
        const fbToken = await getIdToken();
        if (fbToken) headers.Authorization = `Bearer ${fbToken}`;
      }
      const res = await fetch('/api/games/overview', { headers });
      if (res.ok) {
        const data = (await res.json()) as ArenaOverview;
        setOverview(data);
        setLiveLeaderboard(data.leaderboard || []);
        setLiveOnlineCount(data.onlineCount || 0);
      }
    } catch {
      // ignore initial offline load
    }
  }, [playerToken, getIdToken]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  // Real-time Server-Sent Events (SSE) subscription for live leaderboard updates
  useEffect(() => {
    const es = new EventSource('/api/games/leaderboard/stream');
    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);
    es.addEventListener('leaderboard', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data) as {
          type?: string;
          playerName?: string;
          gameTitle?: string;
          xpAwarded?: number;
          onlineCount?: number;
          leaderboard?: GameLeaderboardEntry[];
        };
        if (Array.isArray(payload.leaderboard)) {
          const withMeFlag = payload.leaderboard.map((row) => ({
            ...row,
            isMe: Boolean(player?.playerId && row.playerId === player.playerId),
          }));
          setLiveLeaderboard(withMeFlag);
        }
        if (typeof payload.onlineCount === 'number') setLiveOnlineCount(payload.onlineCount);
        if (payload.type === 'score:updated' && payload.playerName) {
          setLastLiveEvent(
            `${payload.playerName} earned +${payload.xpAwarded ?? 0} XP in ${payload.gameTitle || 'Arena'}`
          );
        } else if (payload.type === 'player:registered' && payload.playerName) {
          setLastLiveEvent(`${payload.playerName} joined the Arena`);
        } else if (payload.type === 'player:joined_game' && payload.playerName) {
          setLastLiveEvent(`${payload.playerName} entered ${payload.gameTitle || 'a game'}`);
        }
      } catch {
        // ignore malformed frame
      }
    });
    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [player?.playerId]);

  const launchGame = useCallback(
    async (slug: string, modeOverride?: GameMode, titleHint?: string, tokenOverride?: string | null) => {
      const tok = tokenOverride !== undefined ? tokenOverride : playerToken;
      if (!tok) {
        pendingLaunchRef.current = { slug, mode: modeOverride, title: titleHint };
        setAuthModalOpen(true);
        return;
      }

      setLoadingGame(true);
      try {
        const res = await fetch(`/api/games/${encodeURIComponent(slug)}`, {
          headers: {
            Authorization: `Bearer ${tok}`,
            'x-devlearn-player-token': tok,
          },
        });
        if (res.status === 401) {
          setPlayerToken(null);
          setPlayer(null);
          pendingLaunchRef.current = { slug, mode: modeOverride, title: titleHint };
          setAuthModalOpen(true);
          return;
        }
        if (!res.ok) {
          showToast('Could not load game.', 'error');
          return;
        }
        const data = (await res.json()) as {
          game: ArenaGameDef;
          attemptToken: string;
          clearedChallengeIds?: string[];
        };
        setActiveGame({
          game: data.game,
          attemptToken: data.attemptToken,
          clearedChallengeIds: data.clearedChallengeIds || [],
          mode: modeOverride || selectedMode,
        });
        setTab('play');
      } catch {
        showToast('Failed to start game.', 'error');
      } finally {
        setLoadingGame(false);
      }
    },
    [playerToken, selectedMode, showToast]
  );

  const handleAuthenticated = async (data: {
    token: string;
    player: { playerId: string; displayName: string };
    profile: ArenaPlayerProfile;
  }) => {
    setPlayerToken(data.token);
    setPlayer(data.player);
    setAuthModalOpen(false);
    showToast(`Welcome, ${data.player.displayName}!`, 'success');
    void loadOverview(data.token);

    const pending = pendingLaunchRef.current;
    pendingLaunchRef.current = null;
    if (pending) {
      await launchGame(pending.slug, pending.mode, pending.title, data.token);
    }
  };

  const handleLogout = async () => {
    if (playerToken) {
      try {
        await fetch('/api/games/auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${playerToken}`,
            'x-devlearn-player-token': playerToken,
          },
        });
      } catch {
        // ignore network errors
      }
    }
    setPlayerToken(null);
    setPlayer(null);
    setActiveGame(null);
    setTab('arena');
    showToast('Signed out from Game Arena.', 'info');
    void loadOverview(null);
  };

  const getAdminToken = useCallback(async () => {
    try {
      const fbToken = await getIdToken();
      if (fbToken && user?.email === 'datasciencecity23@gmail.com') return fbToken;
    } catch {
      // ignore
    }
    return null;
  }, [getIdToken, user?.email]);

  const filteredGames = useMemo(() => {
    const list = overview?.games || [];
    const q = search.trim().toLowerCase();
    return list.filter((g) => {
      if (domainFilter !== 'All' && g.domain !== domainFilter) return false;
      if (q && !`${g.title} ${g.domain} ${g.tagline} ${g.skillsTaught.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [overview?.games, domainFilter, search]);

  const p = overview?.profile;
  const totalRoundsAvailable = overview?.analytics.totalRoundsAllGames || 2880;

  if (tab === 'play' && activeGame && playerToken && player) {
    return (
      <GamePlayEngine
        game={activeGame.game}
        mode={activeGame.mode}
        attemptToken={activeGame.attemptToken}
        playerToken={playerToken}
        playerName={player.displayName}
        initialClearedIds={activeGame.clearedChallengeIds}
        onBack={() => {
          setActiveGame(null);
          setTab('arena');
          void loadOverview();
        }}
        onAttemptScored={() => {
          void loadOverview();
        }}
        onAuthExpired={() => {
          setActiveGame(null);
          setPlayerToken(null);
          setPlayer(null);
          setTab('arena');
          setAuthModalOpen(true);
        }}
      />
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {authModalOpen && (
        <GameAuthModal
          targetGameTitle={pendingLaunchRef.current?.title}
          onClose={() => {
            setAuthModalOpen(false);
            pendingLaunchRef.current = null;
          }}
          onAuthenticated={(data) => void handleAuthenticated(data)}
        />
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-fuchsia-300">
            NEXORA Career Game Arena · 32 Games × 90 Rounds = {totalRoundsAvailable.toLocaleString()} Challenges
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Play. Learn. Solve. Level Up.
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {player ? (
            <>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-400/45 bg-emerald-950/35 text-emerald-100 font-bold">
                <User className="w-3.5 h-3.5" /> {player.displayName}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-violet-400/35 bg-[#120A2E] text-violet-100 font-bold">
                <Zap className="w-3.5 h-3.5 text-fuchsia-300" /> Lv.{p?.level || 1} · {p?.xp || 0} XP
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-amber-400/35 bg-[#120A2E] text-amber-200 font-bold">
                <Coins className="w-3.5 h-3.5" /> {p?.coins || 0}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-orange-400/35 bg-[#120A2E] text-orange-200 font-bold">
                <Flame className="w-3.5 h-3.5" /> {p?.currentStreak || 0}d
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-400/40 bg-rose-950/35 text-rose-200 font-bold cursor-pointer hover:bg-rose-900/45"
              >
                <LogOut className="w-3.5 h-3.5" /> Switch Player
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                pendingLaunchRef.current = null;
                setAuthModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white explore-cta cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" /> Player Sign In / Register
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-violet-400/20 pb-3">
        {([
          { key: 'arena', label: `All Games (${overview?.analytics.totalAvailableGames ?? 32})`, icon: Gamepad2 },
          { key: 'leaderboard', label: `Live Leaderboard (${liveLeaderboard.length})`, icon: Trophy },
          { key: 'analytics', label: 'My Analytics', icon: BarChart3 },
          { key: 'achievements', label: 'Achievements', icon: Award },
          { key: 'admin', label: 'Admin', icon: ShieldCheck },
        ] as const).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === item.key
                  ? 'sidebar-active-glow text-white'
                  : 'bg-[#100926] border border-violet-400/20 text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'arena' && (
        <div className="space-y-5">
          {/* Daily Challenge Banner */}
          {overview?.dailyChallenge && (
            <div className="rounded-3xl border border-fuchsia-400/35 bg-gradient-to-r from-[#230E52] via-[#130A36] to-[#081A36] p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-200">
                  <Sparkles className="w-3 h-3" /> Daily Challenge · +{overview.dailyChallenge.bonusXp} Bonus XP
                </span>
                <h2 className="font-headline text-xl font-extrabold text-white">
                  {overview.dailyChallenge.gameTitle || overview.dailyChallenge.gameSlug}
                </h2>
                <p className="text-xs text-slate-300">
                  {overview.dailyChallenge.domain} · 90 Rounds (30 Beginner · 30 Intermediate · 30 Advanced) · Real-time live leaderboard
                </p>
              </div>
              <button
                type="button"
                disabled={loadingGame}
                onClick={() =>
                  void launchGame(
                    overview.dailyChallenge.gameSlug,
                    'Daily Challenge',
                    overview.dailyChallenge.gameTitle
                  )
                }
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer inline-flex items-center gap-1.5"
              >
                <Play className="w-4 h-4" /> Play Full Screen
              </button>
            </div>
          )}

          {/* Filters & Mode Selector */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any of 32 career games or skills..."
                className="w-full rounded-xl border border-violet-400/30 bg-[#100926] pl-9 pr-3 py-2.5 text-xs text-white"
              />
            </div>
            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value as 'All' | GameDomain)}
              className="rounded-xl border border-violet-400/30 bg-[#100926] px-3 py-2.5 text-xs text-white"
            >
              <option value="All">All 7 Domains</option>
              {GAME_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value as GameMode)}
              className="rounded-xl border border-violet-400/30 bg-[#100926] px-3 py-2.5 text-xs text-white"
            >
              <option value="Career Mission">Mode: Career Mission</option>
              <option value="Practice">Mode: Practice</option>
              <option value="Timed Challenge">Mode: Timed Challenge</option>
              <option value="Daily Challenge">Mode: Daily Challenge</option>
            </select>
          </div>

          {/* Playable Game Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGames.map((g) => {
              const completed = Boolean(p?.completedGameSlugs?.includes(g.slug));
              const bCnt = g.beginnerCount ?? 30;
              const iCnt = g.intermediateCount ?? 30;
              const aCnt = g.advancedCount ?? 30;
              return (
                <article
                  key={g.slug}
                  className={`rounded-2xl border ${completed ? 'border-emerald-400/45' : 'border-violet-400/25'} bg-[#100926]/95 overflow-hidden flex flex-col justify-between hover:border-fuchsia-400/60 transition-all`}
                >
                  <div className={`bg-gradient-to-r ${g.accentFrom} ${g.accentTo} px-4 py-3 flex items-center justify-between gap-2`}>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/95">
                      #{g.number} · {ENGINE_LABELS[g.engineType]}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-black/40 text-amber-200">
                      {g.totalRounds ?? g.challengeCount} Rounds
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-headline text-base font-bold text-white">{g.title}</h3>
                        {completed && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                            Played
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-fuchsia-300">{g.domain}</p>
                      <p className="text-xs text-slate-300 leading-relaxed">{g.tagline}</p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                          {bCnt} Beg
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200">
                          {iCnt} Int
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-fuchsia-500/15 border border-fuchsia-400/30 text-fuchsia-200">
                          {aCnt} Adv
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={loadingGame}
                      onClick={() => void launchGame(g.slug, undefined, g.title)}
                      className="w-full py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" /> Play Full Screen
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'leaderboard' && (
        <div className="rounded-2xl border border-violet-400/30 bg-[#100926]/95 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-lg font-extrabold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-300" /> Real-Time Arena Leaderboard
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Displays ONLY real signed-in players ordered strictly by server-verified points. Zero fake or automated entries.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold border ${
                  sseConnected
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                }`}
              >
                <Radio className="w-3.5 h-3.5" /> {sseConnected ? 'LIVE STREAM' : 'Reconnecting...'}
              </span>
              <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 font-bold">
                {liveOnlineCount} Online Now
              </span>
            </div>
          </div>

          {lastLiveEvent && (
            <div className="rounded-xl border border-fuchsia-400/35 bg-fuchsia-950/25 px-3.5 py-2 text-xs text-fuchsia-100">
              Live update: {lastLiveEvent}
            </div>
          )}

          {liveLeaderboard.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/20 bg-[#08041A] p-8 text-center space-y-3">
              <p className="text-sm font-bold text-white">No real players registered yet.</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Because this leaderboard never uses fake or bot names, it starts empty. Sign in with your name and password and complete a round to claim Rank #1 in real time!
              </p>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer inline-flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" /> Join Leaderboard Now
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {liveLeaderboard.map((row) => (
                <div
                  key={row.playerId}
                  className={`rounded-xl px-4 py-3.5 border text-xs space-y-2 ${
                    row.isMe
                      ? 'border-fuchsia-400/70 bg-fuchsia-500/15'
                      : row.rank === 1
                      ? 'border-amber-400/60 bg-amber-950/20'
                      : 'border-white/10 bg-[#08041A]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-headline text-base font-extrabold w-8 shrink-0 ${
                          row.rank === 1
                            ? 'text-amber-300'
                            : row.rank === 2
                            ? 'text-slate-200'
                            : row.rank === 3
                            ? 'text-orange-300'
                            : 'text-cyan-300'
                        }`}
                      >
                        #{row.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-white text-sm flex items-center gap-2 flex-wrap">
                          {row.displayName}
                          {row.isMe && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-fuchsia-500/30 border border-fuchsia-400/50 text-fuchsia-100">
                              You
                            </span>
                          )}
                          {row.isOnline && (
                            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> LIVE
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Lv.{row.level} · {row.gamesParticipatedCount} games participated · {row.roundsClearedCount} rounds cleared · {row.accuracy}% accuracy · {row.streak}d streak
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-headline text-base font-extrabold text-amber-200">
                        {row.xp.toLocaleString()} XP
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(row.lastActiveAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  {row.gamesParticipatedTitles.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1 border-t border-white/10">
                      <span className="text-[10px] text-slate-400 mr-1">Participated:</span>
                      {row.gamesParticipatedTitles.map((title) => (
                        <span
                          key={title}
                          className="text-[10px] px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-violet-100"
                        >
                          {title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-4">
          {!player && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-950/25 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-100">
              <span>Sign in with your player name & password to track your personal analytics and 2,880-round progress.</span>
              <button type="button" onClick={() => setAuthModalOpen(true)} className="px-3.5 py-1.5 rounded-lg bg-amber-500/25 border border-amber-400/50 text-white font-bold cursor-pointer">
                Sign In
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Tile label="Rounds Cleared" value={`${overview?.analytics.roundsCleared || 0} / ${totalRoundsAvailable.toLocaleString()}`} tone="text-emerald-300" />
            <Tile label="Accuracy" value={`${overview?.analytics.accuracy || 0}%`} tone="text-cyan-300" />
            <Tile label="Verified Attempts" value={String(overview?.analytics.totalAttempts || 0)} tone="text-fuchsia-300" />
            <Tile label="Games Played" value={`${p?.completedGameSlugs?.length || 0} / ${overview?.analytics.totalAvailableGames || 32}`} tone="text-amber-300" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-5 space-y-2.5">
              <h3 className="font-headline text-sm font-bold text-white">XP By Career Domain</h3>
              {GAME_DOMAINS.map((d) => {
                const xp = p?.domainXp?.[d] || 0;
                return (
                  <div key={d} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-300">{d}</span>
                      <span className="font-bold text-cyan-300">{xp} XP</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${Math.min(100, xp / 10)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-5 space-y-3">
              <h3 className="font-headline text-sm font-bold text-white">Recent Attempts</h3>
              {(overview?.recentAttempts || []).length === 0 ? (
                <p className="text-xs text-slate-400">Play any game to start tracking accuracy and growth.</p>
              ) : (
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {overview!.recentAttempts.map((a) => (
                    <div key={a.id} className="rounded-lg border border-white/10 bg-[#08041A] px-3 py-2 flex items-center justify-between text-xs gap-2">
                      <span className="text-white truncate">{a.gameTitle} ({a.difficulty})</span>
                      <span className={a.isCorrect ? 'text-emerald-300 font-bold shrink-0' : 'text-rose-300 font-bold shrink-0'}>
                        {a.scorePercent}% · +{a.xpAwarded} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => navigate('/project-accelerator')} className="w-full py-2 rounded-xl text-xs font-semibold border border-emerald-400/40 bg-emerald-500/15 text-emerald-100 cursor-pointer">
                Apply Skills in 5X Project Accelerator →
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'achievements' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ARENA_ACHIEVEMENTS.map((ach) => {
            const unlocked = Boolean(p?.badges?.includes(ach.id));
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-5 space-y-1.5 ${
                  unlocked ? 'border-amber-400/55 bg-amber-950/25' : 'border-white/10 bg-[#100926]/75 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Award className={`w-5 h-5 ${unlocked ? 'text-amber-300' : 'text-slate-500'}`} />
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${unlocked ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/10 text-slate-400'}`}>
                    {unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
                <h3 className="font-headline text-sm font-bold text-white">{ach.title}</h3>
                <p className="text-xs text-slate-300">{ach.description}</p>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'admin' && (
        <GameAdminManager
          games={overview?.allGamesAdmin || overview?.games || []}
          getAdminToken={getAdminToken}
          onChanged={() => loadOverview()}
          onNotify={showToast}
        />
      )}
    </div>
  );
}

function Tile({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/85 p-4">
      <p className={`font-headline text-2xl font-extrabold ${tone}`}>{value}</p>
      <p className="text-[11px] text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}
