import { songNames, type SongName } from './songs'

export type Repeat = 'off' | 'all' | 'one'

export type QueuedSong = { key: number; song: SongName }

export type Playlist = {
  current: SongName | null
  anchor: SongName | null
  order: readonly SongName[]
  queued: QueuedSong[]
  isShuffle: boolean
  repeat: Repeat
  turn: number
  nextKey: number
  played: SongName[]
  liked: SongName[]
}

export type PlaylistAction =
  | { type: 'play'; song: SongName }
  | { type: 'playQueued'; item: QueuedSong }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'enqueue'; song: SongName }
  | { type: 'remove'; key: number }
  | { type: 'shuffle'; order: readonly SongName[] | null }
  | { type: 'repeat' }
  | { type: 'like'; song: SongName }
  | { type: 'clearHistory' }

export const emptyPlaylist: Playlist = {
  current: null,
  anchor: null,
  order: songNames,
  queued: [],
  isShuffle: false,
  repeat: 'all',
  turn: 0,
  nextKey: 1,
  played: [],
  liked: [],
}

const nextRepeat: Record<Repeat, Repeat> = { off: 'all', all: 'one', one: 'off' }

export function findUpcoming({ order, anchor, repeat }: Playlist): SongName[] {
  const place = anchor ? order.indexOf(anchor) : -1
  const after = order.slice(place + 1)

  return repeat === 'off' ? after : [...after, ...order.slice(0, Math.max(0, place))]
}

function start(playlist: Playlist, song: SongName, anchor = song): Playlist {
  const played = [song, ...playlist.played.filter((other) => other !== song)]

  return { ...playlist, current: song, anchor, played, turn: playlist.turn + 1 }
}

function playNext(playlist: Playlist): Playlist {
  const [first, ...queued] = playlist.queued

  if (first) {
    return start({ ...playlist, queued }, first.song, playlist.anchor ?? first.song)
  }

  const song = findUpcoming(playlist)[0]

  return song ? start(playlist, song) : playlist
}

function playPrevious(playlist: Playlist): Playlist {
  const { order, anchor, current } = playlist
  const place = anchor ? order.indexOf(anchor) : 0
  const song = current === anchor ? order.at(place - 1) : anchor

  return song ? start(playlist, song) : playlist
}

function toggle(songs: SongName[], song: SongName): SongName[] {
  return songs.includes(song) ? songs.filter((other) => other !== song) : [...songs, song]
}

export function changePlaylist(playlist: Playlist, action: PlaylistAction): Playlist {
  switch (action.type) {
    case 'play':
      return start(playlist, action.song)

    case 'playQueued': {
      const queued = playlist.queued.filter((item) => item.key !== action.item.key)

      return start({ ...playlist, queued }, action.item.song, playlist.anchor ?? action.item.song)
    }

    case 'next':
      return playNext(playlist)
    case 'previous':
      return playPrevious(playlist)

    case 'enqueue': {
      const item = { key: playlist.nextKey, song: action.song }

      return { ...playlist, queued: [...playlist.queued, item], nextKey: playlist.nextKey + 1 }
    }

    case 'remove':
      return { ...playlist, queued: playlist.queued.filter((item) => item.key !== action.key) }
    case 'shuffle':
      return { ...playlist, isShuffle: action.order !== null, order: action.order ?? songNames }
    case 'repeat':
      return { ...playlist, repeat: nextRepeat[playlist.repeat] }
    case 'like':
      return { ...playlist, liked: toggle(playlist.liked, action.song) }
    case 'clearHistory':
      return { ...playlist, played: [] }
  }
}

export function mixSongs(first: SongName | null): SongName[] {
  const rest = songNames
    .filter((song) => song !== first)
    .map((song) => ({ song, rank: Math.random() }))
    .sort((left, right) => left.rank - right.rank)
    .map(({ song }) => song)

  return first ? [first, ...rest] : rest
}
