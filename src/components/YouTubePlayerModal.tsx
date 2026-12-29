import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ListVideo,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface YTPlayerInstance {
  destroy: () => void;
  stopVideo: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVolume: () => number;
  setVolume: (volume: number) => void;
  isMuted: () => boolean;
  mute: () => void;
  unMute: () => void;
  getPlaybackRate: () => number;
  setPlaybackRate: (suggestedRate: number) => void;
  getAvailablePlaybackRates: () => number[];
  getAvailableQualityLevels?: () => string[];
  getPlaybackQuality?: () => string;
  setPlaybackQuality?: (suggestedQuality: string) => void;
  getPlayerState: () => number;
}

interface YTPlayerEvent {
  target: YTPlayerInstance;
  data: number;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      width?: string | number;
      height?: string | number;
      host?: string;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: YTPlayerEvent) => void;
        onStateChange?: (event: YTPlayerEvent) => void;
        onError?: (event: YTPlayerEvent) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

import {
  extractSingleYouTubeVideoId,
  getYouTubeEmbedUrl,
  isDisallowedYouTubeUrl,
  normalizeVideoEntry,
} from '../lib/youtube';

export const extractYouTubeVideoId = extractSingleYouTubeVideoId;

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeAPI(): Promise<YTGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube Player API requires a browser environment.'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTGlobal>((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    const timeoutId = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error('YouTube player script timed out.'));
    }, 7000);

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      if (typeof previousReady === 'function') {
        previousReady();
      }
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error('YouTube Player API failed to initialize.'));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        window.clearTimeout(timeoutId);
        ytApiPromise = null;
        reject(new Error('Could not load YouTube IFrame Player API.'));
      };
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag?.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }
    }
  });

  return ytApiPromise;
}

type PlayerStatus = 'loading' | 'ready' | 'playing' | 'paused' | 'buffering' | 'ended' | 'error';

const ERROR_MESSAGES: Record<number, string> = {
  2: 'This video ID is invalid or malformed.',
  5: 'This video cannot be played inside the embedded player.',
  100: 'This video is unavailable or has been removed.',
  101: 'This video cannot be embedded inside NEXORA. Please skip to another course video below.',
  150: 'This video cannot be embedded inside NEXORA. Please skip to another course video below.',
};

const QUALITY_LABELS: Record<string, string> = {
  auto: 'Auto',
  tiny: '144p',
  small: '240p',
  medium: '360p',
  large: '480p',
  hd720: '720p HD',
  hd1080: '1080p HD',
  highres: '1440p+',
};

const DEFAULT_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface PlayableVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  language?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  duration?: string;
}

interface YouTubePlayerModalProps {
  video: PlayableVideo | null;
  playlist?: PlayableVideo[];
  onSelectVideo?: (video: PlayableVideo) => void;
  onClose: () => void;
  isCompleted?: boolean;
  onToggleComplete?: () => void;
  onVideoEnded?: () => void;
}

export function YouTubePlayerModal({
  video,
  playlist,
  onSelectVideo,
  onClose,
  isCompleted,
  onToggleComplete,
  onVideoEnded,
}: YouTubePlayerModalProps) {
  const modalBoxRef = useRef<HTMLDivElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const onVideoEndedRef = useRef(onVideoEnded);
  const isSeekingRef = useRef(false);

  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [availableSpeeds, setAvailableSpeeds] = useState<number[]>(DEFAULT_SPEEDS);
  const [quality, setQuality] = useState('auto');
  const [availableQualities, setAvailableQualities] = useState<string[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [useNativeEmbed, setUseNativeEmbed] = useState(false);
  const [useStandardHost, setUseStandardHost] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
  const [resolvingAlt, setResolvingAlt] = useState(false);
  const [resolvedOverride, setResolvedOverride] = useState<PlayableVideo | null>(null);
  const failedIdsRef = useRef<Set<string>>(new Set());

  const activeEntry = resolvedOverride || video;
  const disallowedSource = activeEntry ? isDisallowedYouTubeUrl(activeEntry.videoUrl) : false;
  const resolvedVideoId =
    activeEntry && !disallowedSource
      ? extractSingleYouTubeVideoId(activeEntry.videoId, activeEntry.videoUrl)
      : null;
  const fallbackThumbUrl =
    activeEntry?.thumbnailUrl || (resolvedVideoId ? `https://i.ytimg.com/vi/${resolvedVideoId}/hqdefault.jpg` : '');
  const effectivePlaylist = (playlist && playlist.length > 0 ? playlist : []).filter(
    (item) => Boolean(extractSingleYouTubeVideoId(item.videoId, item.videoUrl))
  );
  const currentIndex = activeEntry
    ? effectivePlaylist.findIndex((item) => item.videoId === activeEntry.videoId)
    : -1;
  const canPrev = Boolean(onSelectVideo && currentIndex > 0);
  const canNext = Boolean(onSelectVideo && currentIndex >= 0 && currentIndex < effectivePlaylist.length - 1);

  useEffect(() => {
    setResolvedOverride(null);
    setRecoveryNotice(null);
    setUseStandardHost(false);
    setUseNativeEmbed(false);
    failedIdsRef.current.clear();
  }, [video?.videoId, video?.videoUrl]);

  const tryAutoRecover = useCallback(
    async (badId: string | null, reason: string) => {
      if (badId) failedIdsRef.current.add(badId);

      // Step 1: Pick the next unfailed valid single video from the lesson playlist
      const nextFromPlaylist = effectivePlaylist.find((item) => {
        const vid = extractSingleYouTubeVideoId(item.videoId, item.videoUrl);
        return Boolean(vid && !failedIdsRef.current.has(vid));
      });
      if (nextFromPlaylist) {
        setRecoveryNotice(`${reason} Switched automatically to another verified lesson.`);
        if (onSelectVideo) {
          onSelectVideo(nextFromPlaylist);
        } else {
          setResolvedOverride(nextFromPlaylist);
        }
        return;
      }

      // Step 2: Ask NEXORA backend resolver for a verified embeddable single video ID
      if (resolvingAlt) return;
      setResolvingAlt(true);
      setRecoveryNotice(`${reason} Searching for a verified playable lesson inside NEXORA...`);
      try {
        const topic = video?.title || 'programming tutorial';
        const lang = video?.language === 'Hindi' || video?.language === 'Telugu' ? video.language : 'English';
        const excludeIds = Array.from(failedIdsRef.current).join(',');
        const resp = await fetch(
          `/api/youtube/resolve?topic=${encodeURIComponent(topic)}&language=${encodeURIComponent(lang)}&excludeIds=${encodeURIComponent(excludeIds)}`
        );
        const data = await resp.json();
        const normalized = data?.video ? normalizeVideoEntry(data.video as PlayableVideo) : null;
        if (normalized && !failedIdsRef.current.has(normalized.videoId)) {
          setResolvedOverride(normalized);
          setRecoveryNotice(`Loaded verified replacement video: ${normalized.title}`);
          setErrorMessage(null);
          setStatus('loading');
          return;
        }
        setStatus('error');
        setErrorMessage(`${reason} No alternative playable video was found for this topic yet.`);
        setRecoveryNotice(null);
      } catch {
        setStatus('error');
        setErrorMessage(`${reason} Unable to load an alternative video right now.`);
        setRecoveryNotice(null);
      } finally {
        setResolvingAlt(false);
      }
    },
    [effectivePlaylist, onSelectVideo, resolvingAlt, video?.language, video?.title]
  );

  useEffect(() => {
    onVideoEndedRef.current = onVideoEnded;
  }, [onVideoEnded]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlayPause = useCallback(() => {
    const p = playerRef.current;
    if (!p || status === 'loading' || status === 'error') return;
    try {
      if (status === 'playing' || status === 'buffering') {
        p.pauseVideo();
      } else {
        p.playVideo();
      }
    } catch {
      // ignore player state race
    }
  }, [status]);

  const skipBy = useCallback((deltaSeconds: number) => {
    const p = playerRef.current;
    if (!p) return;
    try {
      const now = Number(p.getCurrentTime?.() || 0);
      const total = Number(p.getDuration?.() || duration || 0);
      const target = Math.max(0, total > 0 ? Math.min(total, now + deltaSeconds) : now + deltaSeconds);
      p.seekTo(target, true);
      setCurrentTime(target);
    } catch {
      // ignore
    }
  }, [duration]);

  const handleSeek = (value: number) => {
    setCurrentTime(value);
    const p = playerRef.current;
    if (!p) return;
    try {
      p.seekTo(value, true);
    } catch {
      // ignore
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, nextVol));
    setVolume(clamped);
    const p = playerRef.current;
    if (!p) return;
    try {
      p.setVolume(clamped);
      if (clamped === 0) {
        p.mute();
        setIsMuted(true);
      } else if (isMuted) {
        p.unMute();
        setIsMuted(false);
      }
    } catch {
      // ignore
    }
  };

  const toggleMute = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (isMuted) {
        p.unMute();
        setIsMuted(false);
        if (volume === 0) {
          p.setVolume(60);
          setVolume(60);
        }
      } else {
        p.mute();
        setIsMuted(true);
      }
    } catch {
      // ignore
    }
  }, [isMuted, volume]);

  const handleSpeedChange = (nextRate: number) => {
    setSpeed(nextRate);
    const p = playerRef.current;
    if (!p) return;
    try {
      p.setPlaybackRate(nextRate);
    } catch {
      // ignore
    }
  };

  const handleQualityChange = (nextQ: string) => {
    setQuality(nextQ);
    const p = playerRef.current;
    if (!p || !p.setPlaybackQuality) return;
    try {
      p.setPlaybackQuality(nextQ);
    } catch {
      // ignore
    }
  };

  const toggleFullscreen = useCallback(async () => {
    const target = playerContainerRef.current || modalBoxRef.current;
    if (!target) return;
    try {
      if (!document.fullscreenElement) {
        await target.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  }, []);

  const selectPrevVideo = useCallback(() => {
    if (canPrev && onSelectVideo) onSelectVideo(effectivePlaylist[currentIndex - 1]);
  }, [canPrev, onSelectVideo, effectivePlaylist, currentIndex]);

  const selectNextVideo = useCallback(() => {
    if (canNext && onSelectVideo) onSelectVideo(effectivePlaylist[currentIndex + 1]);
  }, [canNext, onSelectVideo, effectivePlaylist, currentIndex]);

  // Keyboard shortcuts strictly inside the NEXORA player
  useEffect(() => {
    if (!video) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        if (e.key === 'Escape') onClose();
        return;
      }
      if (e.key === 'Escape') {
        if (document.fullscreenElement) return;
        onClose();
      } else if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        skipBy(-10);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'l') {
        e.preventDefault();
        skipBy(10);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [video, onClose, togglePlayPause, skipBy, toggleMute, toggleFullscreen]);

  // Initialize YouTube IFrame API player strictly with a validated single video ID
  useEffect(() => {
    if (!activeEntry || !hostRef.current || useNativeEmbed) return;
    if (disallowedSource || !resolvedVideoId) {
      const msg = disallowedSource
        ? 'This lesson source was a search list or playlist rather than a single video ID.'
        : 'This lesson does not have a valid single YouTube video ID.';
      setStatus('loading');
      setErrorMessage(msg);
      void tryAutoRecover(activeEntry.videoId || null, msg);
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setErrorMessage(null);
    setCurrentTime(0);
    setDuration(0);
    setQuality('auto');
    setAvailableQualities([]);

    const host = hostRef.current;
    host.innerHTML = '';
    const mountTarget = document.createElement('div');
    mountTarget.className = 'w-full h-full';
    host.appendChild(mountTarget);

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled || !mountTarget.isConnected) return;
        playerRef.current = new YT.Player(mountTarget, {
          width: '100%',
          height: '100%',
          host: useStandardHost ? 'https://www.youtube.com' : 'https://www.youtube-nocookie.com',
          videoId: resolvedVideoId,
          playerVars: {
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            autoplay: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              setStatus('ready');
              try {
                const dur = Number(event.target.getDuration?.() || 0);
                if (dur > 0) setDuration(dur);
                const rates = event.target.getAvailablePlaybackRates?.();
                if (Array.isArray(rates) && rates.length > 0) setAvailableSpeeds(rates);
                const vol = Number(event.target.getVolume?.() ?? 100);
                setVolume(vol);
                setIsMuted(Boolean(event.target.isMuted?.()));
                event.target.playVideo();
              } catch {
                // ignore
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              try {
                const dur = Number(event.target.getDuration?.() || 0);
                if (dur > 0) setDuration(dur);
                const qList = event.target.getAvailableQualityLevels?.();
                if (Array.isArray(qList) && qList.length > 0) {
                  setAvailableQualities(qList);
                  const curQ = event.target.getPlaybackQuality?.();
                  if (curQ) setQuality(curQ);
                }
              } catch {
                // ignore
              }
              switch (event.data) {
                case YT.PlayerState.PLAYING:
                  setStatus('playing');
                  break;
                case YT.PlayerState.PAUSED:
                  setStatus('paused');
                  break;
                case YT.PlayerState.BUFFERING:
                  setStatus('buffering');
                  break;
                case YT.PlayerState.ENDED:
                  setStatus('ended');
                  onVideoEndedRef.current?.();
                  break;
                default:
                  break;
              }
            },
            onError: (event) => {
              if (cancelled) return;
              const code = Number(event.data);
              // Try standard youtube.com embed host once if privacy host rejects embed
              if (!useStandardHost && (code === 101 || code === 150 || code === 5)) {
                setUseStandardHost(true);
                return;
              }
              const msg = ERROR_MESSAGES[code] || 'This video cannot be embedded inside NEXORA.';
              void tryAutoRecover(resolvedVideoId, msg);
            },
          },
        });
      })
      .catch(() => {
        if (cancelled) return;
        setUseNativeEmbed(true);
        setStatus('ready');
      });

    return () => {
      cancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors if the iframe was already removed.
        }
        playerRef.current = null;
      }
      if (host) {
        host.innerHTML = '';
      }
    };
  }, [activeEntry, resolvedVideoId, disallowedSource, useNativeEmbed, useStandardHost, tryAutoRecover]);

  // Poll current time & duration while player is active
  useEffect(() => {
    if (!video || status === 'loading' || status === 'error') return;
    const timer = window.setInterval(() => {
      const p = playerRef.current;
      if (!p || isSeekingRef.current) return;
      try {
        const cur = Number(p.getCurrentTime?.() || 0);
        const dur = Number(p.getDuration?.() || 0);
        setCurrentTime(cur);
        if (dur > 0) setDuration(dur);
      } catch {
        // ignore
      }
    }, 350);
    return () => window.clearInterval(timer);
  }, [video, status]);

  if (!video) return null;

  const statusLabel: Record<PlayerStatus, string> = {
    loading: 'Loading player...',
    ready: 'Ready',
    playing: 'Playing',
    paused: 'Paused',
    buffering: 'Buffering...',
    ended: 'Finished',
    error: 'Unavailable in embed',
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${video.title}`}
    >
      <div
        ref={modalBoxRef}
        className="w-full max-w-4xl max-h-[96vh] flex flex-col bg-[#0D1024] rounded-2xl overflow-hidden border border-violet-400/40 shadow-[0_0_50px_-10px_rgba(139,92,246,0.55)] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#121632]">
          <div className="min-w-0 pr-4">
            <p className="text-sm font-semibold text-white truncate">{activeEntry?.title || video.title}</p>
            <p className="text-[11px] text-slate-300 truncate">
              {activeEntry?.channelTitle || video.channelTitle}
              {activeEntry?.language || video.language ? ` · ${activeEntry?.language || video.language}` : ''} · {statusLabel[status]} · In-site player
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {resolvedVideoId && (
              <button
                type="button"
                onClick={() => setUseNativeEmbed((prev) => !prev)}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 cursor-pointer"
                title="Switch between custom NEXORA controls and native YouTube embed controls (recommended if mobile playback pauses)"
              >
                {useNativeEmbed ? 'Custom Controls' : 'Native Controls'}
              </button>
            )}
            {effectivePlaylist.length > 1 && onSelectVideo && (
              <button
                type="button"
                onClick={() => setShowPlaylist((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  showPlaylist
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <ListVideo className="w-3.5 h-3.5" />
                <span>Videos ({effectivePlaylist.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close video player"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {recoveryNotice && (
          <div className="px-4 py-2 bg-indigo-950/90 border-b border-indigo-400/30 text-[11px] text-indigo-100 flex items-center justify-between gap-2">
            <span>{recoveryNotice}</span>
            <button
              type="button"
              onClick={() => setRecoveryNotice(null)}
              className="text-indigo-300 hover:text-white font-semibold cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Video Frame + Custom Controls Wrapper (supports fullscreen with controls intact) */}
        <div ref={playerContainerRef} className="flex flex-col bg-black flex-1 min-h-0">
          <div
            className="relative aspect-video bg-black w-full overflow-hidden select-none"
            onContextMenu={(e) => e.preventDefault()}
          >
            {useNativeEmbed && resolvedVideoId ? (
              <iframe
                key={`native-${resolvedVideoId}-${useStandardHost ? 'std' : 'nc'}`}
                src={getYouTubeEmbedUrl(resolvedVideoId, {
                  useStandardHost,
                  autoplay: true,
                  controls: 1,
                  origin: window.location.origin,
                })}
                title={activeEntry?.title || video.title}
                className="w-full h-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <>
                <div ref={hostRef} className="w-full h-full pointer-events-none" />

                {/* Transparent click shield: lets user Play/Pause inside website & prevents navigating away to YouTube */}
                {status !== 'error' && status !== 'loading' && (
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={status === 'playing' ? 'Pause video' : 'Play video'}
                    className="absolute inset-0 z-10 w-full h-full bg-transparent cursor-pointer focus:outline-none group"
                  >
                    {(status === 'paused' || status === 'ended') && (
                      <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-violet-600/90 text-white shadow-2xl border border-white/25 transition group-hover:scale-105">
                        <Play className="w-7 h-7 ml-1 fill-white" />
                      </span>
                    )}
                  </button>
                )}

                {status === 'loading' && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black text-slate-200 text-xs pointer-events-none">
                    {fallbackThumbUrl && (
                      <img
                        src={fallbackThumbUrl}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover opacity-35"
                      />
                    )}
                    <Loader2 className="relative w-7 h-7 animate-spin text-violet-300" />
                    <span className="relative font-semibold drop-shadow">Loading in-site player...</span>
                  </div>
                )}

                {status === 'buffering' && (
                  <div className="absolute inset-0 z-15 flex items-center justify-center pointer-events-none">
                    <Loader2 className="w-8 h-8 animate-spin text-cyan-300 drop-shadow" />
                  </div>
                )}

                {status === 'error' && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#090C1B] px-6 text-center text-slate-200">
                    <p className="text-sm font-medium max-w-md">{errorMessage}</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {resolvedVideoId && (
                        <button
                          type="button"
                          onClick={() => {
                            setErrorMessage(null);
                            setUseNativeEmbed(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold border border-cyan-400/50 bg-cyan-500/15 text-cyan-100 rounded-xl cursor-pointer hover:bg-cyan-500/25"
                        >
                          Try Direct Embed
                        </button>
                      )}
                      {canNext && (
                        <button
                          type="button"
                          onClick={selectNextVideo}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-gradient-to-r from-violet-600 to-cyan-500 text-white rounded-xl cursor-pointer hover:brightness-110"
                        >
                          Skip to Next Video <SkipForward className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Custom NEXORA Control Bar (Play, Pause, Skip -10/+10, Prev/Next, Seek, Volume, Speed, Quality, Fullscreen) */}
          <div className="bg-[#0B0E20] border-t border-white/10 px-3 sm:px-4 py-2.5 space-y-2">
            {/* Interactive Progress / Seek Bar */}
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[11px] text-slate-300 tabular-nums w-11 text-right">
                {formatTime(currentTime)}
              </span>
              <div className="relative flex-1 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden pointer-events-none">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration > 0 ? duration : 100}
                  step={1}
                  value={duration > 0 ? currentTime : 0}
                  aria-label="Seek video position"
                  onMouseDown={() => {
                    isSeekingRef.current = true;
                  }}
                  onMouseUp={() => {
                    isSeekingRef.current = false;
                  }}
                  onTouchStart={() => {
                    isSeekingRef.current = true;
                  }}
                  onTouchEnd={() => {
                    isSeekingRef.current = false;
                  }}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums w-11">
                {formatTime(duration)}
              </span>
            </div>

            {/* Action Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              {/* Playback & Skip Controls */}
              <div className="flex items-center gap-1 sm:gap-1.5">
                {effectivePlaylist.length > 1 && onSelectVideo && (
                  <button
                    type="button"
                    disabled={!canPrev}
                    onClick={selectPrevVideo}
                    aria-label="Previous video"
                    title="Previous video"
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 disabled:opacity-35 cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => skipBy(-10)}
                  aria-label="Skip back 10 seconds"
                  title="Skip back 10s (J / Left Arrow)"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="font-mono text-[10px]">10s</span>
                </button>

                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={status === 'playing' ? 'Pause' : 'Play'}
                  title={status === 'playing' ? 'Pause (Space)' : 'Play (Space)'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 text-white font-bold cursor-pointer"
                >
                  {status === 'playing' ? (
                    <>
                      <Pause className="w-4 h-4 fill-white" />
                      <span className="hidden sm:inline">Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-white" />
                      <span className="hidden sm:inline">Play</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => skipBy(10)}
                  aria-label="Skip forward 10 seconds"
                  title="Skip forward 10s (L / Right Arrow)"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 cursor-pointer"
                >
                  <span className="font-mono text-[10px]">10s</span>
                  <RotateCw className="w-3.5 h-3.5" />
                </button>

                {effectivePlaylist.length > 1 && onSelectVideo && (
                  <button
                    type="button"
                    disabled={!canNext}
                    onClick={selectNextVideo}
                    aria-label="Next video"
                    title="Next video"
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 disabled:opacity-35 cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                )}

                {/* Volume & Mute */}
                <div className="hidden sm:flex items-center gap-1.5 ml-1 pl-2 border-l border-white/10">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    title="Mute / Unmute (M)"
                    className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    aria-label="Volume"
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-16 accent-violet-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Speed, Quality, Complete, Fullscreen */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <label className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                  <span className="sr-only">Playback speed</span>
                  <select
                    value={speed}
                    onChange={(e) => handleSpeedChange(Number(e.target.value))}
                    aria-label="Select playback speed"
                    className="rounded-lg border border-white/15 bg-[#151A38] px-2 py-1 text-[11px] font-mono text-white outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    {availableSpeeds.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}x
                      </option>
                    ))}
                  </select>
                </label>

                {availableQualities.length > 0 && (
                  <label className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                    <span className="sr-only">Video quality</span>
                    <select
                      value={quality}
                      onChange={(e) => handleQualityChange(e.target.value)}
                      aria-label="Select video quality"
                      className="rounded-lg border border-white/15 bg-[#151A38] px-2 py-1 text-[11px] font-mono text-white outline-none focus:border-cyan-400 cursor-pointer"
                    >
                      {availableQualities.map((q) => (
                        <option key={q} value={q}>
                          {QUALITY_LABELS[q] || q}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {onToggleComplete && (
                  <button
                    type="button"
                    onClick={onToggleComplete}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      isCompleted
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{isCompleted ? 'Completed' : 'Mark done'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  title="Fullscreen (F)"
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* In-Site Video Selector Drawer (when multiple videos are available on this page) */}
        {showPlaylist && effectivePlaylist.length > 1 && onSelectVideo && (
          <div className="max-h-48 overflow-y-auto border-t border-white/10 bg-[#0F132A] p-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1 mb-1">
              Select a Video Available on NEXORA
            </p>
            {effectivePlaylist.map((item, idx) => {
              const active = item.videoId === video.videoId;
              return (
                <button
                  key={item.videoId}
                  type="button"
                  onClick={() => onSelectVideo(item)}
                  className={`w-full text-left flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                    active
                      ? 'border-violet-400 bg-violet-500/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[10px] text-slate-400 w-5 shrink-0">{idx + 1}.</span>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{item.title}</p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {item.channelTitle}
                        {item.duration ? ` · ${item.duration}` : ''}
                      </p>
                    </div>
                  </div>
                  {active && (
                    <span className="text-[10px] font-bold text-cyan-300 shrink-0">Playing</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
