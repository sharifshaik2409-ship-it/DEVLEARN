import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, X } from 'lucide-react';

interface YTPlayerInstance {
  destroy: () => void;
  stopVideo: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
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

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const YOUTUBE_URL_ID_REGEX = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/;

export function extractYouTubeVideoId(videoId?: string, videoUrl?: string): string | null {
  if (videoId && YOUTUBE_ID_REGEX.test(videoId)) return videoId;
  if (videoUrl) {
    const match = videoUrl.match(YOUTUBE_URL_ID_REGEX);
    if (match?.[1]) return match[1];
  }
  return null;
}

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
    }, 12000);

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
  5: 'This video cannot be played in the embedded HTML5 player.',
  100: 'This video was removed or marked private on YouTube.',
  101: 'The video owner disabled embedded playback outside YouTube.',
  150: 'The video owner disabled embedded playback outside YouTube.',
};

export interface PlayableVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  language?: string;
  videoUrl: string;
}

interface YouTubePlayerModalProps {
  video: PlayableVideo | null;
  onClose: () => void;
  isCompleted?: boolean;
  onToggleComplete?: () => void;
  onVideoEnded?: () => void;
}

export function YouTubePlayerModal({
  video,
  onClose,
  isCompleted,
  onToggleComplete,
  onVideoEnded,
}: YouTubePlayerModalProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const onVideoEndedRef = useRef(onVideoEnded);
  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    onVideoEndedRef.current = onVideoEnded;
  }, [onVideoEnded]);

  useEffect(() => {
    if (!video) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [video, onClose]);

  const resolvedVideoId = video ? extractYouTubeVideoId(video.videoId, video.videoUrl) : null;

  useEffect(() => {
    if (!video || !hostRef.current) return;
    if (!resolvedVideoId) {
      setStatus('error');
      setErrorMessage('This entry does not contain a valid embeddable YouTube video ID.');
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setErrorMessage(null);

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
          videoId: resolvedVideoId,
          playerVars: {
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            autoplay: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              setStatus('ready');
              event.target.playVideo();
            },
            onStateChange: (event) => {
              if (cancelled) return;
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
              setStatus('error');
              setErrorMessage(
                ERROR_MESSAGES[event.data] || 'Playback failed in the embedded player. Open it directly on YouTube.'
              );
            },
          },
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to load the YouTube player right now.'
        );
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
  }, [video, resolvedVideoId]);

  if (!video) return null;

  const safeHref = video.videoUrl.startsWith('https://') || video.videoUrl.startsWith('http://')
    ? video.videoUrl
    : resolvedVideoId
      ? `https://www.youtube.com/watch?v=${resolvedVideoId}`
      : 'https://www.youtube.com';

  const statusLabel: Record<PlayerStatus, string> = {
    loading: 'Loading player...',
    ready: 'Ready',
    playing: 'Playing',
    paused: 'Paused',
    buffering: 'Buffering...',
    ended: 'Finished',
    error: 'Unavailable in embed',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${video.title}`}
    >
      <div
        className="w-full max-w-3xl bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="min-w-0 pr-4">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{video.title}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {video.channelTitle}
              {video.language ? ` · ${video.language}` : ''} · {statusLabel[status]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
            aria-label="Close video player"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative aspect-video bg-black">
          <div ref={hostRef} className="w-full h-full" />
          {status === 'loading' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/90 text-slate-200 text-xs pointer-events-none">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Initializing YouTube player...</span>
            </div>
          )}
          {status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950 px-6 text-center text-slate-200">
              <p className="text-sm font-medium max-w-md">{errorMessage}</p>
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg"
              >
                Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            {onToggleComplete && (
              <button
                type="button"
                onClick={onToggleComplete}
                className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                  isCompleted
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isCompleted ? 'Completed' : 'Mark completed'}
              </button>
            )}
            {status === 'ended' && !isCompleted && (
              <span className="text-emerald-600 dark:text-emerald-400">Tutorial finished.</span>
            )}
          </div>
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 font-medium inline-flex items-center gap-1 hover:underline"
          >
            Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
