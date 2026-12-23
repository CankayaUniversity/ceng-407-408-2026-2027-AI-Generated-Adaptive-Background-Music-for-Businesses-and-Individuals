'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {social} from '../social/api';
import {audioUrl, fetchTracks, rememberedMoods} from './trackApi';
import type {Track} from './types';

interface Player {
  /** The generated songs, newest first. */
  tracks: Track[];
  /** Reads the song list again, e.g. after one was generated. */
  refresh: () => Promise<void>;
  current: Track | null;
  isPlaying: boolean;
  position: number;
  duration: number;
  /** 0–100. */
  volume: number;
  isShuffle: boolean;
  /** Repeats the current song. */
  isRepeat: boolean;
  error: string | null;
  /** `queue` is what "next" walks through; without one it is the generated songs. */
  play: (track: Track, queue?: Track[]) => void;
  /** Plays or pauses `track`, or the current song when none is given. */
  toggle: (track?: Track, queue?: Track[]) => void;
  next: () => void;
  previous: () => void;
  seek: (sec: number) => void;
  setVolume: (volume: number) => void;
  setIsShuffle: (on: boolean) => void;
  setIsRepeat: (on: boolean) => void;
}

const Context = createContext<Player | null>(null);

/**
 * Holds the one <audio> element. It sits above the pages, so music keeps playing
 * while the user moves between them.
 */
export function PlayerProvider({children}: {children: ReactNode}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(70);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<Track[] | null>(null);

  const refresh = useCallback(async () => {
    try {
      setTracks(await fetchTracks());
      setError(null);
      // Also puts new songs into the account's library. Not signed in yet: nothing to do.
      await social.sync(rememberedMoods()).catch(() => {});
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The songs could not be loaded.');
    }
  }, []);

  useEffect(() => {
    let isStale = false;
    fetchTracks().then(
      list => {
        if (!isStale) {
          setTracks(list);
          social.sync(rememberedMoods()).catch(() => {});
        }
      },
      (e: Error) => !isStale && setError(e.message),
    );
    return () => {
      isStale = true;
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  const play = useCallback((track: Track, list?: Track[]) => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    setCurrent(track);
    setQueue(list ?? null);
    setPosition(0);
    setDuration(track.durationSec);
    setError(null);
    audio.src = track.audioUrl ?? audioUrl(track.id);
    // The browser may refuse to start sound without a recent click; Play still works then.
    audio.play().catch(() => {});
    // For the listening history. It may fail before onboarding, which is fine.
    social.played(track.id).catch(() => {});
  }, []);

  const step = useCallback(
    (offset: 1 | -1) => {
      const list = queue ?? tracks;
      if (list.length === 0) {
        return;
      }
      const index = list.findIndex(t => t.id === current?.id);
      if (isShuffle && list.length > 1) {
        const others = list.filter((_, i) => i !== index);
        play(others[Math.floor(Math.random() * others.length)], queue ?? undefined);
        return;
      }
      // Wraps around, so background music does not stop at the end of the list.
      const start = index === -1 && offset === -1 ? 0 : index;
      play(list[(start + offset + list.length) % list.length], queue ?? undefined);
    },
    [tracks, queue, current, isShuffle, play],
  );

  const toggle = useCallback(
    (track?: Track, list?: Track[]) => {
      const audio = audioRef.current;
      const target = track ?? current ?? tracks[0];
      if (!audio || !target) {
        return;
      }
      if (target.id !== current?.id) {
        play(target, list);
      } else if (audio.paused) {
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    },
    [current, tracks, play],
  );

  const seek = useCallback((sec: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = sec;
      setPosition(sec);
    }
  }, []);

  const previous = useCallback(() => {
    // Like most players: past the first seconds, "previous" restarts the song.
    if (position > 3) {
      seek(0);
    } else {
      step(-1);
    }
  }, [position, seek, step]);

  const next = useCallback(() => step(1), [step]);

  const value = useMemo<Player>(
    () => ({
      tracks,
      refresh,
      current,
      isPlaying,
      position,
      duration,
      volume,
      isShuffle,
      isRepeat,
      error,
      play,
      toggle,
      next,
      previous,
      seek,
      setVolume: setVolumeState,
      setIsShuffle,
      setIsRepeat,
    }),
    [
      tracks, refresh, current, isPlaying, position, duration, volume, isShuffle, isRepeat, error,
      play, toggle, next, previous, seek,
    ],
  );

  return (
    <Context value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        loop={isRepeat}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={next}
        onTimeUpdate={e => setPosition(e.currentTarget.currentTime)}
        onLoadedMetadata={e => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onError={() => {
          setIsPlaying(false);
          setError('This song could not be played. The server keeps only the newest five.');
        }}
      />
    </Context>
  );
}

export function usePlayer(): Player {
  const player = useContext(Context);
  if (!player) {
    throw new Error('usePlayer needs a PlayerProvider');
  }
  return player;
}
