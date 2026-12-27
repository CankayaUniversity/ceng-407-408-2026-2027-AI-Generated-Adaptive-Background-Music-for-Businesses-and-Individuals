import type { paths } from './schema'

type Method = 'delete' | 'patch' | 'post' | 'put'

type PathWith<Name extends Method | 'get'> = {
  [Path in keyof paths]: paths[Path][Name] extends undefined ? never : Path
}[keyof paths]

type ChangeRequest = { [Name in Method]: `${Name} ${PathWith<Name>}` }[Method]

export type Change = ChangeRequest | 'song failed' | 'song ready'

export type AdminChange = Extract<
  Change,
  `${string} /api/admin/${string}` | 'post /api/reports/{report_id}/decision'
>

export type Place = PathWith<'get'> | 'page'

export type Places<Name extends Change> = Record<Name, readonly Place[]>

const songs = [
  '/api/songs',
  '/api/songs/liked',
  '/api/songs/closest',
  '/api/songs/{song_id}/similar',
  '/api/home',
  '/api/explore',
  '/api/search',
  '/api/users/{username}',
  '/api/users/{username}/songs',
] as const

const songsInWork = ['/api/songs', '/api/songs/allowance', '/api/plans/{plan_id}'] as const

const playlists = [
  '/api/playlists',
  '/api/explore',
  '/api/search',
  '/api/users/{username}',
  '/api/users/{username}/playlists',
] as const

const people = [
  '/api/users/{username}',
  '/api/users/{username}/followers',
  '/api/users/{username}/following',
  '/api/home',
  '/api/explore',
  '/api/search',
  'page',
] as const

const notifications = ['/api/notifications', '/api/notifications/count'] as const

const songsInWorkAndNews = [...songsInWork, ...notifications] as const

export const placesToReload: Places<Exclude<Change, AdminChange>> = {
  'song ready': [...songs, ...songsInWorkAndNews],
  'song failed': songsInWorkAndNews,

  'post /api/songs': songsInWorkAndNews,
  'post /api/songs/{song_id}/again': songsInWorkAndNews,
  'post /api/songs/{song_id}/cancel': songsInWork,
  'post /api/plans': [],
  'post /api/plans/{plan_id}/songs/{number}': songsInWorkAndNews,
  'patch /api/songs/{song_id}': [
    ...songs,
    '/api/songs/{song_id}',
    '/api/playlists/{playlist_id}',
    '/api/plans/{plan_id}',
    '/api/plays',
    'page',
  ],
  'delete /api/songs/{song_id}': [
    ...songs,
    ...playlists,
    '/api/playlists/{playlist_id}',
    '/api/plans/{plan_id}',
    '/api/plays',
    'page',
  ],
  'put /api/songs/{song_id}/like': ['/api/songs/liked'],
  'delete /api/songs/{song_id}/like': ['/api/songs/liked'],

  'post /api/playlists': playlists,
  'patch /api/playlists/{playlist_id}': [
    ...playlists,
    ...songs,
    '/api/playlists/{playlist_id}',
    'page',
  ],
  'delete /api/playlists/{playlist_id}': playlists,
  'post /api/playlists/{playlist_id}/restore': playlists,
  'post /api/playlists/{playlist_id}/copy': playlists,
  'post /api/playlists/{playlist_id}/songs': [...playlists, '/api/playlists/{playlist_id}', 'page'],
  'put /api/playlists/{playlist_id}/songs': [...playlists, '/api/playlists/{playlist_id}', 'page'],
  'put /api/playlists/{playlist_id}/save': ['/api/playlists', '/api/playlists/{playlist_id}'],
  'delete /api/playlists/{playlist_id}/save': ['/api/playlists', '/api/playlists/{playlist_id}'],

  'post /api/plays': ['/api/plays'],
  'delete /api/plays': ['/api/plays', '/api/home'],

  'put /api/users/{username}/follow': people,
  'delete /api/users/{username}/follow': people,
  'patch /api/users/me': [...people, ...songs, '/api/styles'],
  'put /api/users/me/picture': people,
  'delete /api/users/me/picture': people,
  'post /api/users/me/deletion': [],

  'post /api/moods/analysis': ['/api/moods', '/api/home'],
  'post /api/moods/words': ['/api/moods', '/api/home'],
  'delete /api/moods/{mood_id}': ['/api/moods', '/api/home'],

  'post /api/notifications/read': ['/api/notifications/count'],
  'delete /api/notifications': notifications,
  'post /api/reports': [],

  'post /api/auth/sign-up-links': [],
  'post /api/auth/sign-up-links/open': [],
  'post /api/auth/sign-up': [],
  'post /api/auth/login': [],
  'post /api/auth/logout': [],
  'post /api/auth/password-links': [],
  'post /api/auth/password': [],
  'put /api/auth/password': ['/api/auth/devices'],
  'delete /api/auth/devices': ['/api/auth/devices'],
  'delete /api/auth/devices/{device_id}': ['/api/auth/devices'],
}

export function findPlaces(places: Partial<Places<Change>>, change: string): readonly Place[] {
  return new Map<string, readonly Place[]>(Object.entries(places)).get(change) ?? []
}
