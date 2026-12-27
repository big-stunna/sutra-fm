/** Safe wrapper around the browser Media Session API for background playback controls. */

export interface MediaSessionMetadataInput {
  title: string;
  artist?: string;
  album?: string;
  artworkUrl?: string;
}

export interface MediaSessionHandlers {
  onPlay?: () => void;
  onPause?: () => void;
  onSeekBackward?: (offsetSeconds: number) => void;
  onSeekForward?: (offsetSeconds: number) => void;
  onSeekTo?: (seconds: number) => void;
}

export function buildMediaMetadataPayload(input: MediaSessionMetadataInput): {
  title: string;
  artist: string;
  album: string;
  artwork?: { src: string; sizes: string; type: string }[];
} {
  return {
    title: input.title.trim() || 'Sutra.fm Audio Lesson',
    artist: input.artist?.trim() || 'Sutra.fm',
    album: input.album?.trim() || 'Sutra.fm Learning Studio',
    ...(input.artworkUrl
      ? { artwork: [{ src: input.artworkUrl, sizes: '512x512', type: 'image/jpeg' }] }
      : {}),
  };
}

function getSession(): MediaSession | null {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return null;
  return navigator.mediaSession ?? null;
}

export function bindMediaSession(
  metadata: MediaSessionMetadataInput,
  handlers: MediaSessionHandlers,
): () => void {
  const session = getSession();
  if (!session) return () => {};

  if (typeof MediaMetadata !== 'undefined') {
    try {
      session.metadata = new MediaMetadata(buildMediaMetadataPayload(metadata));
    } catch {
      // ignore unsupported MediaMetadata construction
    }
  }

  const trySet = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
    try {
      session.setActionHandler(action, fn);
    } catch {
      // ignore unsupported action
    }
  };

  trySet('play', handlers.onPlay ? () => handlers.onPlay!() : null);
  trySet('pause', handlers.onPause ? () => handlers.onPause!() : null);
  trySet(
    'seekbackward',
    handlers.onSeekBackward ? (details) => handlers.onSeekBackward!(details.seekOffset ?? 10) : null,
  );
  trySet(
    'seekforward',
    handlers.onSeekForward ? (details) => handlers.onSeekForward!(details.seekOffset ?? 15) : null,
  );
  trySet(
    'seekto',
    handlers.onSeekTo
      ? (details) => {
          if (typeof details.seekTime === 'number' && Number.isFinite(details.seekTime)) {
            handlers.onSeekTo!(details.seekTime);
          }
        }
      : null,
  );

  return () => {
    trySet('play', null);
    trySet('pause', null);
    trySet('seekbackward', null);
    trySet('seekforward', null);
    trySet('seekto', null);
  };
}

export function syncMediaSessionPlaybackState(params: {
  isPlaying: boolean;
  elapsed: number;
  duration: number;
  playbackRate: number;
}): void {
  const session = getSession();
  if (!session) return;
  try {
    session.playbackState = params.isPlaying ? 'playing' : 'paused';
    if (typeof session.setPositionState === 'function' && params.duration > 0) {
      session.setPositionState({
        duration: params.duration,
        playbackRate: Math.max(0.25, Math.min(4, params.playbackRate || 1)),
        position: Math.max(0, Math.min(params.duration, params.elapsed || 0)),
      });
    }
  } catch {
    // ignore invalid position state
  }
}
