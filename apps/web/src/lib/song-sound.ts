export const songLengths = ['1', '2', '3'] as const

export type SongLength = (typeof songLengths)[number]

export type Sound = {
  hasVocals: boolean
  length: SongLength
}

type SavedSound = {
  instrumental: boolean
  length_ms: number
}

export const usualSound: Sound = { hasVocals: false, length: '2' }

const millisecondsOfMinute = 60_000

export function readSound({ instrumental, length_ms: milliseconds }: SavedSound): Sound {
  const minutes = String(Math.round(milliseconds / millisecondsOfMinute))

  return {
    hasVocals: !instrumental,
    length: songLengths.find((length) => length === minutes) ?? '3',
  }
}

export function writeSound({ hasVocals, length }: Sound): SavedSound {
  return { instrumental: !hasVocals, length_ms: Number(length) * millisecondsOfMinute }
}
