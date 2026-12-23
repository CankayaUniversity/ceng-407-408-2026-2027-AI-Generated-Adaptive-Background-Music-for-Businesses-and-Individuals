/** The /api/social endpoints of the demo server (apps/demo/demo/social). */

import {ApiError, request} from '../api/client';
import type {MoodVector} from '../mood/types';
import type {Track} from '../player/types';

export type AccountKind = 'business' | 'person';

export interface Person {
  username: string;
  name: string;
  bio: string;
  kind: AccountKind;
  venueType: string;
  city: string;
  genres: string[];
  isSample: boolean;
  isMe: boolean;
  isFollowing: boolean;
  isBlocked: boolean;
  followers: number;
  following: number;
}

export interface Settings {
  privateProfile: boolean;
  showHistory: boolean;
  emailNews: boolean;
  notifyFollowers: boolean;
}

export interface Account extends Person {
  moods: string[];
  settings: Settings;
  unread: number;
}

export interface LyricLine {
  /** Seconds into the song. */
  at: number;
  text: string;
}

export interface Song {
  id: string;
  title: string;
  prompt: string;
  summary: string;
  genre: string;
  durationSec: number;
  mood: MoodVector | null;
  audioUrl: string;
  owner: {username: string; name: string};
  isMine: boolean;
  isPublic: boolean;
  isLiked: boolean;
  likes: number;
  plays: number;
  createdAt: string;
  /** Empty for instrumental songs. */
  lyrics: LyricLine[];
}

export interface Playlist {
  id: number;
  title: string;
  description: string;
  isPublic: boolean;
  isMine: boolean;
  owner: {username: string; name: string};
  tracks: Song[];
}

export interface ProfileInput {
  name: string;
  username: string;
  bio: string;
  city: string;
  venueType: string;
  genres: string[];
  moods: string[];
}

export interface Notice {
  id: number;
  text: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface ProfilePage {
  person: Person;
  isHidden: boolean;
  tracks: Song[];
  playlists: Playlist[];
  followers: Person[];
  following: Person[];
}

export interface ReportInput {
  targetType: 'track' | 'playlist' | 'user';
  targetId: string;
  reason: 'spam' | 'offensive' | 'copyright' | 'impersonation' | 'other';
  details: string;
}

const NEUTRAL: MoodVector = {valence: 0, energy: 0, texture: 0};

/** A library song in the shape the player and the cover art use. */
export function toTrack(song: Song): Track {
  return {
    id: song.id,
    title: song.title,
    credit: song.owner.name,
    durationSec: song.durationSec,
    mood: song.mood ?? NEUTRAL,
    isMoodKnown: song.mood !== null,
    prompt: song.prompt,
    audioUrl: song.audioUrl,
  };
}

/** Like request(), for answers without a body (HTTP 204). */
async function send(method: string, path: string): Promise<void> {
  const res = await fetch(`/api/social${path}`, {method}).catch(() => null);
  if (!res?.ok) {
    const body = (await res?.json().catch(() => null)) as {detail?: unknown} | null | undefined;
    throw new ApiError(
      typeof body?.detail === 'string' ? body.detail : 'The server did not accept this.',
      res?.status ?? 0,
    );
  }
}

const get = <T>(path: string) => request<T>(`/api/social${path}`);

const write = <T>(method: string, path: string, data: unknown) =>
  request<T>(`/api/social${path}`, {
    method,
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data),
  });

const name = encodeURIComponent;

export const social = {
  me: () => get<Account>('/me'),
  suggestions: () => get<Array<{username: string; name: string; bio: string}>>('/suggestions'),
  onboard: (data: ProfileInput & {kind: AccountKind; follow: string[]}) =>
    write<Account>('POST', '/onboarding', data),
  editMe: (data: ProfileInput) => write<Account>('PATCH', '/me', data),
  saveSettings: (data: Settings) => write<Settings>('PUT', '/me/settings', data),
  deleteMe: () => send('DELETE', '/me'),
  logout: () => send('POST', '/logout'),
  exportUrl: '/api/social/me/export',
  sync: (moods: Record<string, MoodVector>) => write<{added: number}>('POST', '/sync', {moods}),

  home: () => get<Record<'recent' | 'following' | 'forYou' | 'mine', Song[]>>('/home'),
  search: (q: string) =>
    get<{tracks: Song[]; playlists: Playlist[]; people: Person[]}>(`/search?q=${name(q)}`),
  explore: (genre: string) =>
    get<{genres: string[]; tracks: Song[]; playlists: Playlist[]; people: Person[]}>(
      `/explore?genre=${name(genre)}`,
    ),
  library: () => get<{mine: Song[]; liked: Song[]; playlists: Playlist[]}>('/library'),

  track: (id: string) =>
    get<{track: Song; more: Song[]; myPlaylists: Array<{id: number; title: string; hasTrack: boolean}>}>(
      `/tracks/${name(id)}`,
    ),
  like: (id: string, on: boolean) =>
    request<Song>(`/api/social/tracks/${name(id)}/like`, {method: on ? 'PUT' : 'DELETE'}),
  setPublic: (id: string, isPublic: boolean) =>
    write<Song>('PATCH', `/tracks/${name(id)}`, {isPublic}),
  played: (id: string) => send('POST', `/tracks/${name(id)}/play`),

  playlist: (id: string) => get<Playlist>(`/playlists/${name(id)}`),
  createPlaylist: (data: {title: string; description: string; isPublic: boolean}) =>
    write<Playlist>('POST', '/playlists', data),
  editPlaylist: (id: number, data: {title: string; description: string; isPublic: boolean}) =>
    write<Playlist>('PATCH', `/playlists/${id}`, data),
  deletePlaylist: (id: number) => send('DELETE', `/playlists/${id}`),
  setInPlaylist: (playlistId: number, trackId: string, on: boolean) =>
    send(on ? 'PUT' : 'DELETE', `/playlists/${playlistId}/tracks/${name(trackId)}`),

  profile: (username: string) => get<ProfilePage>(`/users/${name(username)}`),
  follow: (username: string, on: boolean) =>
    send(on ? 'PUT' : 'DELETE', `/users/${name(username)}/follow`),
  block: (username: string, on: boolean) =>
    send(on ? 'PUT' : 'DELETE', `/users/${name(username)}/block`),
  blocks: () => get<Array<{username: string; name: string}>>('/blocks'),

  history: () => get<Array<{id: number; playedAt: string; track: Song}>>('/history'),
  clearHistory: () => send('DELETE', '/history'),
  notifications: () => get<Notice[]>('/notifications'),
  readNotifications: () => send('POST', '/notifications/read'),
  report: (data: ReportInput) => write<{received: boolean}>('POST', '/reports', data),
  contact: (data: {email: string; subject: string; body: string}) =>
    write<{received: boolean}>('POST', '/contact', data),
};

export function message(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong.';
}
