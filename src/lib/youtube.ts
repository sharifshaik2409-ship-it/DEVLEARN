export const YOUTUBE_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

const DISALLOWED_YOUTUBE_URL_REGEX =
  /youtube\.com\/(?:results|channel\/|c\/|user\/|@|feed\/|playlist\b)|[?&]search_query=/i;

const SINGLE_VIDEO_URL_REGEX =
  /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/i;

export function isValidYouTubeVideoId(videoId?: string | null): videoId is string {
  return typeof videoId === 'string' && YOUTUBE_VIDEO_ID_REGEX.test(videoId.trim());
}

export function isDisallowedYouTubeUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (DISALLOWED_YOUTUBE_URL_REGEX.test(trimmed)) return true;
  // Reject URLs that carry list= without a single v=<11-char-id>
  if (/[?&]list=/i.test(trimmed) && !/[?&]v=[a-zA-Z0-9_-]{11}(?:&|$|#)/i.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Extracts a single valid 11-character YouTube video ID.
 * Explicitly returns null for search lists, playlists without v=, or channel URLs.
 */
export function extractSingleYouTubeVideoId(
  videoId?: string | null,
  videoUrl?: string | null
): string | null {
  if (videoId && isValidYouTubeVideoId(videoId)) {
    if (videoUrl && isDisallowedYouTubeUrl(videoUrl)) return null;
    return videoId.trim();
  }
  if (videoUrl && typeof videoUrl === 'string') {
    const trimmed = videoUrl.trim();
    if (isDisallowedYouTubeUrl(trimmed)) return null;
    const match = trimmed.match(SINGLE_VIDEO_URL_REGEX);
    if (match?.[1] && isValidYouTubeVideoId(match[1])) {
      return match[1];
    }
  }
  return null;
}

export function canonicalYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export function canonicalYouTubeThumbnailUrl(
  videoId: string,
  tier: 'maxresdefault' | 'sddefault' | 'hqdefault' | 'mqdefault' = 'hqdefault'
): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/${tier}.jpg`;
}

export function getYouTubeEmbedUrl(
  videoId: string,
  options?: {
    useStandardHost?: boolean;
    autoplay?: boolean;
    controls?: 0 | 1;
    origin?: string;
  }
): string {
  const host = options?.useStandardHost
    ? 'https://www.youtube.com'
    : 'https://www.youtube-nocookie.com';
  const params = new URLSearchParams({
    playsinline: '1',
    rel: '0',
    modestbranding: '1',
    enablejsapi: '1',
    iv_load_policy: '3',
    autoplay: options?.autoplay === false ? '0' : '1',
    controls: String(options?.controls ?? 1),
  });
  if (options?.origin) {
    params.set('origin', options.origin);
  }
  return `${host}/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export interface NormalizedVideoEntry {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  duration: string;
  language: string;
  thumbnailUrl: string;
  videoUrl: string;
}

export function normalizeVideoEntry<T extends { videoId?: string; videoUrl?: string; thumbnailUrl?: string; title?: string; description?: string; channelTitle?: string; duration?: string; language?: string }>(
  item: T
): (T & NormalizedVideoEntry) | null {
  const validId = extractSingleYouTubeVideoId(item.videoId, item.videoUrl);
  if (!validId) return null;
  return {
    ...item,
    videoId: validId,
    title: String(item.title || 'NEXORA Video Lesson').trim(),
    description: String(item.description || '').trim(),
    channelTitle: String(item.channelTitle || 'YouTube Educator').trim(),
    duration: String(item.duration || '').trim(),
    language: String(item.language || 'English').trim(),
    thumbnailUrl:
      item.thumbnailUrl && /^https:\/\//i.test(item.thumbnailUrl)
        ? item.thumbnailUrl
        : canonicalYouTubeThumbnailUrl(validId, 'hqdefault'),
    videoUrl: canonicalYouTubeWatchUrl(validId),
  };
}
