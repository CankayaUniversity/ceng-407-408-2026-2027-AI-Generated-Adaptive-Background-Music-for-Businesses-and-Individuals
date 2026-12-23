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
  type SyntheticEvent,
} from 'react';
import {social, type LyricLine} from '../social/api';
import {after, inOrder, shuffled, type RepeatMode} from './queue';
import {audioUrl, fetchTracks, rememberedMoods} from './trackApi';
import type {Track} from './types';

/** Stops the music after some minutes, or when the current song ends. */
export type SleepTimer = {type: 'time'; endsAt: number} | {type: 'track'} | null;

/** A song waiting in the queue; `key` tells two copies of one song apart. */
export interface Queued {
  key: number;
  track: Track;
}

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
  repeat: RepeatMode;
  /** Seconds two songs overlap when one ends; 0 turns it off. */
  crossfade: number;
  sleep: SleepTimer;
  /** Seconds left on a timed sleep timer. */
  sleepLeft: number;
  /** Songs added by hand; they play before the rest of the list. */
  queued: Queued[];
  /** What the current list plays after the queued songs. */
  upcoming: Track[];
  /** Likes changed since the pages were loaded, by song id. */
  likes: Record<string, boolean>;
  /** The current song: whether it is liked and its lyrics. */
  isLiked: boolean;
  lyrics: LyricLine[];
  error: string | null;
  /** `list` is what "next" walks through; without one it is the generated songs. */
  play: (track: Track, list?: Track[]) => void;
  /** Plays or pauses `track`, or the current song when none is given. */
  toggle: (track?: Track, list?: Track[]) => void;
  next: () => void;
  previous: () => void;
  seek: (sec: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setIsShuffle: (on: boolean) => void;
  cycleRepeat: () => void;
  setCrossfade: (sec: number) => void;
  /** Minutes, 'track' for the end of this song, or null to turn it off. */
  setSleepTimer: (when: number | 'track' | null) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (key: number) => void;
  /** Starts a song shown under "queue" or "next up" without changing the list. */
  jumpTo: (item: Queued | Track) => void;
  setLike: (id: string, on: boolean) => Promise<void>;
}

const Context = createContext<Player | null>(null);

const PREFS_KEY = 'moodtrack.player';
const SLEEP_FADE_SEC = 10;

/**
 * Holds two <audio> elements (two, so one song can fade into the next). It sits
 * above the pages, so music keeps playing while the user moves between them.
 */
export function PlayerProvider({children}: {children: ReactNode}) {
  const firstRef = useRef<HTMLAudioElement>(null);
  const secondRef = useRef<HTMLAudioElement>(null);
  // Which of the two is the current song, and how loud each is while fading.
  const activeRef = useRef(0);
  const gainRef = useRef([1, 0]);
  const sleepGainRef = useRef(1);
  const volumeRef = useRef(70);
  const lastVolumeRef = useRef(70);
  const fadeTimerRef = useRef<number | undefined>(undefined);
  const hasFadedRef = useRef(false);
  const queueKeyRef = useRef(0);

  const [tracks, setTracks] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);
  const [list, setList] = useState<Track[] | null>(null);
  // The last song played from the list; queued songs do not move it.
  const [anchorId, setAnchorId] = useState<string | null>(null);
  const [queued, setQueued] = useState<Queued[]>([]);
  const [order, setOrder] = useState<string[] | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(70);
  const [isShuffle, setShuffleState] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');
  const [crossfade, setCrossfadeState] = useState(0);
  const [sleep, setSleep] = useState<SleepTimer>(null);
  const [sleepLeft, setSleepLeft] = useState(0);
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [details, setDetails] = useState<{id: string; lyrics: LyricLine[]; isLiked: boolean} | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const deck = useCallback(
    (index = activeRef.current) => (index === 0 ? firstRef : secondRef).current,
    [],
  );

  const applyVolume = useCallback(() => {
    for (const i of [0, 1]) {
      const audio = deck(i);
      if (audio) {
        const level = (volumeRef.current / 100) * gainRef.current[i] * sleepGainRef.current;
        audio.volume = Math.min(1, Math.max(0, level));
      }
    }
  }, [deck]);

  /** Ends a running crossfade at once: the new song is at full level, the old one stops. */
  const endFade = useCallback(() => {
    window.clearInterval(fadeTimerRef.current);
    const active = activeRef.current;
    deck(1 - active)?.pause();
    gainRef.current = active === 0 ? [1, 0] : [0, 1];
    applyVolume();
  }, [deck, applyVolume]);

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
      songs => {
        if (!isStale) {
          setTracks(songs);
          social.sync(rememberedMoods()).catch(() => {});
        }
      },
      (e: Error) => !isStale && setError(e.message),
    );
    return () => {
      isStale = true;
    };
  }, []);

  // The listener's settings are remembered in this browser.
  const hasLoadedPrefs = useRef(false);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? '{}');
        if (typeof saved.volume === 'number') {
          volumeRef.current = saved.volume;
          setVolumeState(saved.volume);
          applyVolume();
        }
        if (typeof saved.crossfade === 'number') {
          setCrossfadeState(saved.crossfade);
        }
        if (saved.repeat === 'off' || saved.repeat === 'one') {
          setRepeat(saved.repeat);
        }
        setShuffleState(saved.isShuffle === true);
      } catch {
        // Unreadable or unavailable storage: the defaults stay.
      }
      hasLoadedPrefs.current = true;
    });
  }, [applyVolume]);

  useEffect(() => {
    if (!hasLoadedPrefs.current) {
      return;
    }
    try {
      window.localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({volume, crossfade, repeat, isShuffle}),
      );
    } catch {
      // Private mode: the settings last until the page is closed.
    }
  }, [volume, crossfade, repeat, isShuffle]);

  const setVolume = useCallback(
    (value: number) => {
      volumeRef.current = value;
      setVolumeState(value);
      applyVolume();
    },
    [applyVolume],
  );

  const toggleMute = useCallback(() => {
    if (volumeRef.current === 0) {
      setVolume(lastVolumeRef.current || 50);
    } else {
      lastVolumeRef.current = volumeRef.current;
      setVolume(0);
    }
  }, [setVolume]);

  /** Puts `track` on, fading over `fadeSec` seconds if something is playing. */
  const start = useCallback(
    (track: Track, fadeSec = 0) => {
      const from = deck();
      if (!from) {
        return;
      }
      endFade();
      let audio = from;
      if (fadeSec > 0 && !from.paused) {
        const old = activeRef.current;
        activeRef.current = 1 - old;
        audio = deck() ?? from;
        const startedAt = performance.now();
        gainRef.current = old === 0 ? [1, 0] : [0, 1];
        fadeTimerRef.current = window.setInterval(() => {
          const done = Math.min(1, (performance.now() - startedAt) / (fadeSec * 1000));
          gainRef.current[old] = 1 - done;
          gainRef.current[1 - old] = done;
          applyVolume();
          if (done === 1) {
            endFade();
          }
        }, 100);
      }
      hasFadedRef.current = false;
      setCurrent(track);
      setPosition(0);
      setDuration(track.durationSec);
      setError(null);
      audio.src = track.audioUrl ?? audioUrl(track.id);
      applyVolume();
      // The browser may refuse to start sound without a recent click; Play still works then.
      audio.play().catch(() => {});
      // For the listening history. It may fail before onboarding, which is fine.
      social.played(track.id).catch(() => {});
    },
    [deck, endFade, applyVolume],
  );

  const songs = list ?? tracks;
  const ordered = useMemo(
    () => inOrder(songs, isShuffle ? order : null),
    [songs, isShuffle, order],
  );
  const upcoming = useMemo(
    () => after(ordered, anchorId, repeat !== 'off'),
    [ordered, anchorId, repeat],
  );

  const play = useCallback(
    (track: Track, newList?: Track[]) => {
      setList(newList ?? null);
      setAnchorId(track.id);
      setOrder(shuffled((newList ?? tracks).map(t => t.id), track.id));
      start(track);
    },
    [tracks, start],
  );

  const jumpTo = useCallback(
    (item: Queued | Track) => {
      if ('key' in item) {
        setQueued(q => q.filter(other => other.key !== item.key));
        start(item.track);
      } else {
        setAnchorId(item.id);
        start(item);
      }
    },
    [start],
  );

  const advance = useCallback(
    (fadeSec = 0) => {
      if (queued.length > 0) {
        setQueued(queued.slice(1));
        start(queued[0].track, fadeSec);
        return;
      }
      const track = upcoming[0] ?? (repeat !== 'off' ? ordered[0] : undefined);
      if (track) {
        setAnchorId(track.id);
        start(track, fadeSec);
      }
    },
    [queued, upcoming, repeat, ordered, start],
  );

  const next = useCallback(() => advance(), [advance]);

  const seek = useCallback(
    (sec: number) => {
      const audio = deck();
      if (audio && current) {
        endFade();
        hasFadedRef.current = false;
        audio.currentTime = sec;
        setPosition(sec);
      }
    },
    [current, deck, endFade],
  );

  const previous = useCallback(() => {
    // Like most players: past the first seconds, "previous" restarts the song.
    if ((deck()?.currentTime ?? 0) > 3 || ordered.length === 0) {
      seek(0);
      return;
    }
    const i = ordered.findIndex(t => t.id === anchorId);
    // After a queued song, "previous" returns to where the list was.
    const isOffList = current?.id !== anchorId;
    const track = isOffList && i !== -1 ? ordered[i] : ordered.at(i <= 0 ? -1 : i - 1);
    if (track) {
      setAnchorId(track.id);
      start(track);
    }
  }, [deck, ordered, anchorId, current, seek, start]);

  const toggle = useCallback(
    (track?: Track, newList?: Track[]) => {
      const audio = deck();
      const target = track ?? current ?? tracks[0];
      if (!audio || !target) {
        return;
      }
      if (target.id !== current?.id) {
        play(target, newList);
      } else if (audio.paused) {
        audio.play().catch(() => {});
      } else {
        endFade();
        audio.pause();
      }
    },
    [current, tracks, play, deck, endFade],
  );

  const setIsShuffle = useCallback(
    (on: boolean) => {
      setShuffleState(on);
      setOrder(on ? shuffled(songs.map(t => t.id), anchorId) : null);
    },
    [songs, anchorId],
  );

  const cycleRepeat = useCallback(
    () => setRepeat(mode => (mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off')),
    [],
  );

  const setSleepTimer = useCallback(
    (when: number | 'track' | null) => {
      sleepGainRef.current = 1;
      applyVolume();
      setSleepLeft(typeof when === 'number' ? when * 60 : 0);
      setSleep(
        when === null
          ? null
          : when === 'track'
            ? {type: 'track'}
            : {type: 'time', endsAt: Date.now() + when * 60_000},
      );
    },
    [applyVolume],
  );

  useEffect(() => {
    if (sleep?.type !== 'time') {
      return;
    }
    const timer = window.setInterval(() => {
      const left = Math.max(0, (sleep.endsAt - Date.now()) / 1000);
      setSleepLeft(Math.ceil(left));
      // The last seconds fade out instead of cutting off.
      sleepGainRef.current = Math.min(1, left / SLEEP_FADE_SEC);
      applyVolume();
      if (left === 0) {
        endFade();
        deck()?.pause();
        sleepGainRef.current = 1;
        applyVolume();
        setSleep(null);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [sleep, applyVolume, endFade, deck]);

  const addToQueue = useCallback((track: Track) => {
    // Read now: the updater below runs later, after the next song may have taken a number.
    const key = ++queueKeyRef.current;
    setQueued(q => [...q, {key, track}]);
  }, []);
  const removeFromQueue = useCallback(
    (key: number) => setQueued(q => q.filter(item => item.key !== key)),
    [],
  );

  // Whether the current song is liked, and its lyrics.
  const currentId = current?.id;
  useEffect(() => {
    if (!currentId) {
      return;
    }
    let isStale = false;
    social.track(currentId).then(
      page => {
        if (!isStale) {
          setDetails({id: currentId, lyrics: page.track.lyrics, isLiked: page.track.isLiked});
        }
      },
      // Not signed in, or a song that is not in the library yet: no lyrics, not liked.
      () => {},
    );
    return () => {
      isStale = true;
    };
  }, [currentId]);

  const setLike = useCallback(async (id: string, on: boolean) => {
    setLikes(l => ({...l, [id]: on}));
    try {
      await social.like(id, on);
    } catch (e) {
      setLikes(l => ({...l, [id]: !on}));
      throw e;
    }
  }, []);

  const songDetails = details && details.id === currentId ? details : null;
  const isLiked = (currentId ? likes[currentId] : undefined) ?? songDetails?.isLiked ?? false;

  // Lock screen, headphone buttons and the keyboard's media keys.
  useEffect(() => {
    if (!('mediaSession' in navigator) || !current) {
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.credit,
      album: 'Moodtrack',
    });
  }, [current]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }
    const session = navigator.mediaSession;
    session.setActionHandler('play', () => void deck()?.play().catch(() => {}));
    session.setActionHandler('pause', () => {
      endFade();
      deck()?.pause();
    });
    session.setActionHandler('previoustrack', previous);
    session.setActionHandler('nexttrack', next);
    session.setActionHandler('seekto', e => seek(e.seekTime ?? 0));
  }, [deck, endFade, previous, next, seek]);

  useEffect(() => {
    if ('mediaSession' in navigator && current && duration > 0) {
      navigator.mediaSession.setPositionState({
        duration,
        position: Math.min(position, duration),
      });
    }
  }, [current, duration, position]);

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
      repeat,
      crossfade,
      sleep,
      sleepLeft,
      queued,
      upcoming,
      likes,
      isLiked,
      lyrics: songDetails?.lyrics ?? [],
      error,
      play,
      toggle,
      next,
      previous,
      seek,
      setVolume,
      toggleMute,
      setIsShuffle,
      cycleRepeat,
      setCrossfade: setCrossfadeState,
      setSleepTimer,
      addToQueue,
      removeFromQueue,
      jumpTo,
      setLike,
    }),
    [
      tracks, refresh, current, isPlaying, position, duration, volume, isShuffle, repeat,
      crossfade, sleep, sleepLeft, queued, upcoming, likes, isLiked, songDetails, error, play,
      toggle, next, previous, seek, setVolume, toggleMute, setIsShuffle, cycleRepeat,
      setSleepTimer, addToQueue, removeFromQueue, jumpTo, setLike,
    ],
  );

  /** Only the current song's element moves the player; the fading one is ignored. */
  const isActive = (e: SyntheticEvent<HTMLAudioElement>) => e.currentTarget === deck();

  const audioElement = (ref: typeof firstRef) => (
    <audio
      ref={ref}
      preload="metadata"
      loop={repeat === 'one' && sleep?.type !== 'track'}
      onPlay={e => isActive(e) && setIsPlaying(true)}
      onPause={e => isActive(e) && setIsPlaying(false)}
      onEnded={e => {
        if (!isActive(e)) {
          return;
        }
        if (sleep?.type === 'track') {
          setSleep(null);
        } else {
          advance();
        }
      }}
      onTimeUpdate={e => {
        if (!isActive(e)) {
          return;
        }
        const {currentTime, duration: length} = e.currentTarget;
        setPosition(currentTime);
        const fadeSec = Math.min(crossfade, length / 3);
        const hasNext = queued.length > 0 || upcoming.length > 0;
        if (
          fadeSec > 0 &&
          length - currentTime <= fadeSec &&
          !hasFadedRef.current &&
          repeat !== 'one' &&
          sleep?.type !== 'track' &&
          hasNext
        ) {
          hasFadedRef.current = true;
          advance(fadeSec);
        }
      }}
      onLoadedMetadata={e => {
        if (isActive(e) && Number.isFinite(e.currentTarget.duration)) {
          setDuration(e.currentTarget.duration);
        }
      }}
      onError={e => {
        if (isActive(e)) {
          setIsPlaying(false);
          setError('This song could not be played. The server keeps only the newest five.');
        }
      }}
    />
  );

  return (
    <Context value={value}>
      {children}
      {audioElement(firstRef)}
      {audioElement(secondRef)}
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
