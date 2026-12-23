/** Generated songs on the demo server, which keeps the newest five. */

import {request} from '../api/client';
import type {MoodVector} from '../mood/types';
import type {Track} from './types';

export interface TrackResponse {
  id: string;
  title: string;
  prompt: string;
  summary: string;
  length_ms: number;
  created_at: string;
}

/**
 * The server does not store the mood of a song, so this browser remembers it for
 * the cover colours and the "closest in your library" list.
 */
const MOODS_KEY = 'moodtrack.trackMoods';
const NEUTRAL: MoodVector = {valence: 0, energy: 0, texture: 0};

function readMoods(): Record<string, MoodVector> {
  try {
    return JSON.parse(window.localStorage.getItem(MOODS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

/** The moods this browser remembers, so the server can keep them with the songs. */
export const rememberedMoods = readMoods;

export function rememberMood(trackId: string, mood: MoodVector) {
  try {
    window.localStorage.setItem(MOODS_KEY, JSON.stringify({...readMoods(), [trackId]: mood}));
  } catch {
    // Storage can be unavailable (private mode); the song then gets a neutral cover.
  }
}

export function toTrack(t: TrackResponse): Track {
  const mood = readMoods()[t.id];
  return {
    id: t.id,
    title: t.title || 'Untitled',
    credit: 'Moodtrack AI',
    durationSec: Math.round(t.length_ms / 1000),
    mood: mood ?? NEUTRAL,
    isMoodKnown: mood !== undefined,
    prompt: t.prompt,
  };
}

/** Newest first. */
export async function fetchTracks(): Promise<Track[]> {
  return (await request<TrackResponse[]>('/api/tracks')).map(toTrack);
}

export function audioUrl(trackId: string) {
  return `/tracks/${encodeURIComponent(trackId)}.mp3`;
}
