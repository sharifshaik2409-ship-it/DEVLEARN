import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Clock,
  HelpCircle,
  Keyboard,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  Repeat2,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  INTERVIEW_STAGES,
  type InterviewSessionRecord,
} from '../types/interviewStudio';
import { useVoiceInterview } from '../lib/useVoiceInterview';
import { PermissionPromptModal, type PermissionKind } from './PermissionPromptModal';
import aiInterviewerAvatar from '../assets/images/ai_interviewer_avatar_1798483213800.jpg';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function InterviewMeetingRoom({
  session,
  practiceTip,
  submitting,
  completing,
  submitError,
  onRetryLastAnswer,
  onSubmitAnswer,
  onEndInterview,
}: {
  session: InterviewSessionRecord;
  practiceTip: string | null;
  submitting: boolean;
  completing: boolean;
  submitError?: string | null;
  onRetryLastAnswer?: () => Promise<void>;
  onSubmitAnswer: (transcript: string, inputMode: 'voice' | 'text', elapsedSeconds: number, notes: string) => Promise<boolean>;
  onEndInterview: (elapsedSeconds: number, endedEarly: boolean) => Promise<void>;
}) {
  const isPractice = session.config.interviewMode === 'Practice Mode';
  const targetSeconds = session.config.durationMinutes * 60;

  const [elapsedSeconds, setElapsedSeconds] = useState(session.elapsedSeconds || 0);
  const [paused, setPaused] = useState(false);
  const [inputMode, setInputMode] = useState<'voice' | 'text'>('voice');
  const [textAnswer, setTextAnswer] = useState('');
  const [notes, setNotes] = useState(session.sessionNotes || '');
  const [showHint, setShowHint] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isNativeFs, setIsNativeFs] = useState(false);
  const [permModalKind, setPermModalKind] = useState<PermissionKind | null>(null);
  const [micAllowed, setMicAllowed] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);
  const lastSpokenRef = useRef<string>('');

  const voice = useVoiceInterview(session.config.language);

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera preview is unavailable in this browser. Continue with voice or text.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      cameraStreamRef.current = stream;
      setCameraOn(true);
      window.setTimeout(() => {
        if (videoRef.current && cameraStreamRef.current) {
          videoRef.current.srcObject = cameraStreamRef.current;
        }
      }, 40);
    } catch {
      setCameraError('Camera permission denied or device busy. The interview works fine without video.');
      setCameraOn(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Realistic periodic AI blinking loop
  useEffect(() => {
    let alive = true;
    let t: number;
    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 3200;
      t = window.setTimeout(() => {
        if (!alive) return;
        setIsBlinking(true);
        window.setTimeout(() => {
          if (!alive) return;
          setIsBlinking(false);
          scheduleBlink();
        }, 165);
      }, delay);
    };
    scheduleBlink();
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const onFs = () => setIsNativeFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await roomRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // fallback: room is already full viewport overlay
    }
  };

  // Real elapsed timer (pausable only in Practice Mode)
  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setElapsedSeconds((prev) => prev + 1), 1000);
    return () => window.clearInterval(t);
  }, [paused]);

  const activeQuestion = session.pendingQuestion?.text || '';
  const activeStage = useMemo(
    () => INTERVIEW_STAGES.find((s) => s.key === session.currentStageKey) || INTERVIEW_STAGES[0],
    [session.currentStageKey]
  );

  // Auto-speak each new interviewer question once
  useEffect(() => {
    if (activeQuestion && activeQuestion !== lastSpokenRef.current) {
      lastSpokenRef.current = activeQuestion;
      setShowHint(false);
      voice.speak(activeQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuestion]);

  const handleSend = async () => {
    const finalText = (inputMode === 'voice' ? voice.transcript : textAnswer).trim();
    if (!finalText) return;
    voice.stopListening();
    const ok = await onSubmitAnswer(finalText, inputMode, elapsedSeconds, notes);
    if (ok) {
      voice.setTranscript('');
      setTextAnswer('');
    }
  };

  const handleRequestMic = () => {
    setInputMode('voice');
    if (micAllowed) {
      void voice.startListening();
    } else {
      setPermModalKind('microphone');
    }
  };

  const handleRequestCamera = () => {
    if (cameraOn) {
      stopCamera();
    } else {
      setPermModalKind('camera');
    }
  };

  const progressPct = Math.min(100, Math.round((elapsedSeconds / Math.max(60, targetSeconds)) * 100));
  const currentStageIndex = INTERVIEW_STAGES.findIndex((s) => s.key === session.currentStageKey);

  // Real waveform bars scaled from live Web Audio mic amplitude or subtle TTS bar when speaking
  const waveformBars = Array.from({ length: 24 }, (_, i) => {
    const active = voice.isListening || voice.isSpeaking;
    const level = voice.isListening ? voice.audioLevel : voice.isSpeaking ? 0.52 : 0;
    const shape = 0.35 + Math.abs(Math.sin((i + 1) * 0.72 + (elapsedSeconds % 5))) * 0.65;
    return active ? Math.max(12, Math.round(level * shape * 100)) : 8;
  });

  return (
    <div
      ref={roomRef}
      className="fixed inset-0 z-50 overflow-y-auto bg-gradient-to-br from-[#060314] via-[#0A0524] to-[#040E22] p-3 sm:p-5"
    >
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Top Full-Screen Meeting Header */}
        <div className="rounded-2xl border border-violet-400/35 bg-[#100926]/95 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Priya · Soft Female AI Interviewer
            </span>
            <span className="text-xs font-bold text-white">{session.config.roleName}</span>
            <span className="text-[11px] text-slate-400">· {session.config.interviewMode} · {session.config.language}</span>
            {(voice.isListening || cameraOn) && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-emerald-400/50 bg-emerald-500/15 text-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {voice.isListening && cameraOn ? 'Mic & Camera Active' : voice.isListening ? 'Mic Live' : 'Local Camera Preview'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isPractice && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-white/20 bg-white/5 text-white cursor-pointer"
              >
                {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                {paused ? 'Resume' : 'Pause'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-cyan-400/40 bg-cyan-500/10 text-cyan-200 cursor-pointer"
              title="Toggle browser fullscreen"
            >
              {isNativeFs ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {isNativeFs ? 'Exit FS' : 'Fullscreen'}
            </button>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-100 text-xs font-mono font-bold">
              <Clock className="w-3.5 h-3.5" />
              {formatTimer(elapsedSeconds)} / {session.config.durationMinutes}:00
            </div>
          </div>
        </div>

        {/* Main Full-Screen Meeting Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* MAIN STAGE */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-3xl border border-violet-400/35 bg-gradient-to-br from-[#170B3E] via-[#0F0729] to-[#070E24] p-5 sm:p-7 flex flex-col items-center text-center gap-4 relative overflow-hidden">
              {/* Optional Local Camera Self-View PiP */}
              {cameraOn && (
                <div className="sm:absolute sm:top-4 sm:right-4 w-28 sm:w-36 aspect-video rounded-xl overflow-hidden border-2 border-emerald-400/60 bg-black shadow-lg z-10">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                    aria-label="Your private camera preview"
                  />
                  <span className="absolute bottom-1 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/70 text-emerald-200">
                    Local only
                  </span>
                </div>
              )}
              {/* Blinking AI Interviewer Studio Portrait */}
              <div className="relative flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className={`absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full blur-2xl transition-opacity duration-300 ${
                    voice.isListening
                      ? 'bg-emerald-500/50 opacity-85 animate-pulse'
                      : voice.isSpeaking
                      ? 'bg-fuchsia-500/60 opacity-95 animate-pulse'
                      : 'bg-cyan-500/30 opacity-45'
                  }`}
                />
                <div
                  className={`relative w-44 h-44 sm:w-52 sm:h-52 rounded-full overflow-hidden border-4 transition-all duration-300 shadow-2xl ${
                    voice.isListening
                      ? 'border-emerald-400 scale-[1.03]'
                      : voice.isSpeaking
                      ? 'border-fuchsia-400 scale-[1.04]'
                      : 'border-cyan-400/65'
                  }`}
                >
                  <img
                    src={aiInterviewerAvatar}
                    alt="AI Interviewer Priya"
                    className={`w-full h-full object-cover object-top transition-transform duration-500 ${
                      voice.isSpeaking ? 'scale-105' : 'scale-100'
                    }`}
                  />
                  {/* Subtle synchronized realistic blinking eyelid overlay positioned over eye region */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-[30%] flex justify-center gap-[13%] transition-transform duration-100 origin-top"
                    style={{
                      transform: isBlinking ? 'scaleY(1)' : 'scaleY(0)',
                    }}
                  >
                    <span className="w-[14%] h-3 rounded-full bg-gradient-to-b from-[#6b4735] via-[#a36f52] to-[#3f261b] opacity-95 shadow-sm" />
                    <span className="w-[14%] h-3 rounded-full bg-gradient-to-b from-[#6b4735] via-[#a36f52] to-[#3f261b] opacity-95 shadow-sm" />
                  </div>
                  {/* Soft speaking rim shimmer */}
                  {voice.isSpeaking && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full ring-4 ring-inset ring-fuchsia-300/60 animate-pulse"
                    />
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Stage {currentStageIndex + 1} of {INTERVIEW_STAGES.length}: {activeStage.label}
                </p>
                <p className="text-xs font-semibold text-slate-300">
                  {voice.isSpeaking
                    ? 'Priya is speaking softly...'
                    : voice.isListening
                    ? 'Listening to your microphone...'
                    : submitting
                    ? 'Analyzing your response & preparing follow-up...'
                    : 'Ready for your response'}
                </p>
              </div>

            {/* Real Audio Waveform */}
            <div className="h-12 w-full max-w-md flex items-center justify-center gap-1" aria-label="Audio level waveform">
              {waveformBars.map((h, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-full transition-all duration-100 ${
                    voice.isListening
                      ? 'bg-emerald-400'
                      : voice.isSpeaking
                      ? 'bg-fuchsia-400'
                      : 'bg-violet-400/25'
                  }`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>

            {/* Active Question Card */}
            <div className="w-full rounded-2xl border border-violet-400/30 bg-black/35 p-5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
                  Question #{session.turns.length + 1}
                  {session.pendingQuestion?.isFollowUp ? ' · Follow-Up' : ''}
                </span>
                {isPractice && session.pendingQuestion?.hintText && (
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:underline cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" /> {showHint ? 'Hide Hint' : 'Show Hint'}
                  </button>
                )}
              </div>
              <p className="text-sm sm:text-base font-medium text-white leading-relaxed">{activeQuestion}</p>
              {isPractice && showHint && session.pendingQuestion?.hintText && (
                <p className="text-xs text-amber-200 bg-amber-950/35 border border-amber-400/35 rounded-xl p-2.5">
                  <strong>Hint:</strong> {session.pendingQuestion.hintText}
                </p>
              )}
              {isPractice && practiceTip && (
                <p className="text-xs text-emerald-200 bg-emerald-950/35 border border-emerald-400/35 rounded-xl p-2.5">
                  <strong>Previous Answer Coach Note:</strong> {practiceTip}
                </p>
              )}
            </div>

            {voice.voiceError && (
              <p className="w-full text-left text-xs text-amber-200 bg-amber-950/40 border border-amber-400/40 rounded-xl p-3">
                {voice.voiceError}
              </p>
            )}
            {cameraError && (
              <p className="w-full text-left text-xs text-amber-200 bg-amber-950/40 border border-amber-400/40 rounded-xl p-3">
                {cameraError}
              </p>
            )}
            {submitError && (
              <div className="w-full flex flex-wrap items-center justify-between gap-2 text-left text-xs text-rose-100 bg-rose-950/45 border border-rose-400/50 rounded-xl p-3">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
                  {submitError}
                </span>
                {onRetryLastAnswer && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void onRetryLastAnswer()}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-rose-500/25 border border-rose-300/60 text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Retry Last Answer
                  </button>
                )}
              </div>
            )}

            {/* Answer Input (Live Voice Transcript OR Text Fallback) */}
            <div className="w-full space-y-2 text-left">
              {inputMode === 'voice' ? (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={voice.transcript + (voice.interimText ? ` ${voice.interimText}` : '')}
                    onChange={(e) => voice.setTranscript(e.target.value)}
                    placeholder="Click Start Microphone below and speak your full answer. Your real-time transcript appears here (you can also edit it before sending)..."
                    className="w-full rounded-xl border border-emerald-400/35 bg-[#08041A] p-3 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  placeholder="Type your complete interview answer here..."
                  className="w-full rounded-xl border border-cyan-400/35 bg-[#08041A] p-3 text-xs text-white placeholder:text-slate-500"
                />
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={submitting || !(inputMode === 'voice' ? voice.transcript : textAnswer).trim()}
                  onClick={() => void handleSend()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Submitting Answer...' : 'Submit Answer & Next Question'}
                </button>
              </div>
            </div>
          </div>

          {/* BOTTOM CONTROLS */}
          <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-3.5 flex flex-wrap items-center justify-center gap-2">
            {!voice.isListening ? (
              <button
                type="button"
                onClick={handleRequestMic}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600/30 border border-emerald-400/60 text-emerald-100 hover:bg-emerald-600/40 cursor-pointer"
              >
                <Mic className="w-4 h-4" /> Start Mic
              </button>
            ) : (
              <button
                type="button"
                onClick={voice.stopListening}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600/30 border border-rose-400/60 text-rose-100 hover:bg-rose-600/40 cursor-pointer"
              >
                <MicOff className="w-4 h-4" /> Stop Mic
              </button>
            )}
            <button
              type="button"
              onClick={handleRequestCamera}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                cameraOn
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                  : 'border-white/20 bg-white/5 text-white'
              }`}
            >
              {cameraOn ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              {cameraOn ? 'Hide Camera' : 'Camera Preview'}
            </button>
            <button
              type="button"
              onClick={() => voice.setIsMuted(!voice.isMuted)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-white/20 bg-white/5 text-white cursor-pointer"
            >
              {voice.isMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
              {voice.isMuted ? 'Unmute Voice' : 'Mute Voice'}
            </button>
            <button
              type="button"
              onClick={() => voice.speak(activeQuestion)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-white/20 bg-white/5 text-white cursor-pointer"
            >
              <Repeat2 className="w-4 h-4" /> Repeat
            </button>
            <button
              type="button"
              onClick={() => setInputMode((m) => (m === 'voice' ? 'text' : 'voice'))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-cyan-400/35 bg-cyan-500/10 text-cyan-100 cursor-pointer"
            >
              <Keyboard className="w-4 h-4" /> {inputMode === 'voice' ? 'Switch to Text' : 'Switch to Voice'}
            </button>
            <button
              type="button"
              disabled={completing}
              onClick={() => {
                voice.stopAllAudio();
                stopCamera();
                void onEndInterview(elapsedSeconds, elapsedSeconds < targetSeconds);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600/25 border border-rose-400/60 text-rose-200 hover:bg-rose-600/40 cursor-pointer disabled:opacity-50"
            >
              <PhoneOff className="w-4 h-4" />
              {completing ? 'Generating Report...' : 'End Interview'}
            </button>
          </div>
        </div>

        {/* SIDE PANEL */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">Interview Progress</span>
              <span className="text-cyan-300 font-bold">{progressPct}% of {session.config.durationMinutes}m</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 transition-all" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="space-y-1.5 pt-1">
              {INTERVIEW_STAGES.map((st, idx) => {
                const done = idx < currentStageIndex;
                const active = st.key === session.currentStageKey;
                return (
                  <div
                    key={st.key}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] flex items-center justify-between border ${
                      active
                        ? 'border-fuchsia-400/60 bg-fuchsia-500/15 text-white font-bold'
                        : done
                        ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-white/5 bg-white/[0.02] text-slate-400'
                    }`}
                  >
                    <span>{idx + 1}. {st.label}</span>
                    <span>{Math.round(st.ratioOfDuration * session.config.durationMinutes)}m</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">Questions Completed</span>
              <span className="text-emerald-300 font-bold">{session.turns.length}</span>
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">Skills Evaluated Now</p>
            <div className="flex flex-wrap gap-1.5">
              {activeStage.skillsEvaluated.map((sk) => (
                <span key={sk} className="text-[10px] px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-violet-100">
                  {sk}
                </span>
              ))}
            </div>
            {session.permittedProjectContext.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Linked Student Projects</p>
                {session.permittedProjectContext.map((p) => (
                  <p key={p.id} className="text-[11px] text-slate-300 truncate">• {p.title}</p>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-4 space-y-2">
            <label className="text-xs font-bold text-white">Personal Session Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jot down points to ask at closing or topics to revise..."
              className="w-full rounded-xl border border-white/15 bg-[#08041A] p-2.5 text-xs text-white placeholder:text-slate-500"
            />
          </div>
        </div>
      </div>
      </div>
      <PermissionPromptModal
        open={Boolean(permModalKind)}
        kind={permModalKind || 'microphone'}
        onAllow={async () => {
          const kind = permModalKind;
          setPermModalKind(null);
          if (kind === 'microphone') {
            setMicAllowed(true);
            await voice.startListening();
          } else if (kind === 'camera') {
            await startCamera();
          }
        }}
        onDeny={() => {
          const kind = permModalKind;
          setPermModalKind(null);
          if (kind === 'microphone') {
            setInputMode('text');
            voice.clearError();
          } else if (kind === 'camera') {
            stopCamera();
          }
        }}
        onNotNow={() => setPermModalKind(null)}
      />
    </div>
  );
}
