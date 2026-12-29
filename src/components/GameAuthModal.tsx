import React, { useState } from 'react';
import { Lock, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { ArenaPlayerProfile } from '../types/gameArena';

interface GameAuthSuccess {
  token: string;
  player: { playerId: string; displayName: string };
  profile: ArenaPlayerProfile;
}

export function GameAuthModal({
  targetGameTitle,
  onClose,
  onAuthenticated,
}: {
  targetGameTitle?: string | null;
  onClose: () => void;
  onAuthenticated: (data: GameAuthSuccess) => void;
}) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Enter your player name (at least 2 characters).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = authMode === 'register' ? '/api/games/auth/register' : '/api/games/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName, password }),
      });
      const json = (await res.json()) as Partial<GameAuthSuccess> & { error?: string };
      if (!res.ok || !json.token || !json.player || !json.profile) {
        setError(json.error || 'Could not sign in. Please check your name and password.');
        return;
      }
      onAuthenticated({
        token: json.token,
        player: json.player,
        profile: json.profile,
      });
    } catch {
      setError('Network error while contacting the Arena server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-violet-400/45 bg-gradient-to-b from-[#170B38] to-[#080417] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200">
              <ShieldCheck className="w-3 h-3" /> Real Player Verification
            </span>
            <h2 className="font-headline text-xl font-extrabold text-white mt-2">
              {authMode === 'register' ? 'Create Player Account' : 'Player Sign In'}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              {targetGameTitle
                ? `Sign in to launch "${targetGameTitle}", save your 90-round progress, and appear on the live leaderboard.`
                : 'Your name & password save your game progress and show your verified points in real time.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in modal"
            className="p-1.5 rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setAuthMode('register');
              setError(null);
            }}
            className={`py-2 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              authMode === 'register' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> New Player
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setError(null);
            }}
            className={`py-2 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              authMode === 'login' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" /> Returning
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="arena-player-name" className="text-xs font-semibold text-violet-100">
              Player Name (Shown on Live Leaderboard)
            </label>
            <input
              id="arena-player-name"
              type="text"
              autoFocus
              required
              minLength={2}
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kiran Kumar"
              className="w-full rounded-xl border border-violet-400/35 bg-[#060312] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-fuchsia-400"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="arena-player-password" className="text-xs font-semibold text-violet-100">
              Password
            </label>
            <input
              id="arena-player-password"
              type="password"
              required
              minLength={6}
              maxLength={100}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-violet-400/35 bg-[#060312] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-fuchsia-400"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-200 bg-rose-950/50 border border-rose-400/40 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl text-xs font-extrabold text-white explore-cta cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            {submitting
              ? 'Verifying...'
              : authMode === 'register'
              ? 'Register & Start Playing'
              : 'Sign In & Continue'}
          </button>

          <p className="text-[11px] text-center text-slate-400">
            Passwords are encrypted with salted hashing on the server. Zero fake players appear on the leaderboard.
          </p>
        </form>
      </div>
    </div>
  );
}
