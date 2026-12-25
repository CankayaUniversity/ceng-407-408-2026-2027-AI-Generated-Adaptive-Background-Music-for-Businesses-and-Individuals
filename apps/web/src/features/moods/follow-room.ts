import { backgroundApi } from '@/lib/api/browser'
import { readData } from '@/lib/api/read-data'
import type { Schema } from '@/lib/api/schema-type'
import { pickMood } from '@/lib/mood'
import { player } from '@/lib/player/player'

import { analyzePhoto } from './analyze-photo'
import { showRoom } from './room-store'

type Reading = Schema<'Reading'>

export type RoomNews = 'fine' | 'noSongs'

export function createRoomFollower() {
  let last: Reading | undefined
  let unanswered: Reading | undefined
  let news: RoomNews = 'fine'

  async function playClosestSongs(room: Reading, signal: AbortSignal) {
    const songs = await readData(
      backgroundApi.GET('/api/songs/closest', { params: { query: pickMood(room) }, signal }),
    )

    signal.throwIfAborted()
    player.getState().followRoom(songs)
    news = songs.length === 0 ? 'noSongs' : 'fine'
    unanswered = undefined
  }

  return async (photo: Blob, signal: AbortSignal): Promise<RoomNews> => {
    const reading = await analyzePhoto(photo, { client: backgroundApi, earlier: last, signal })

    signal.throwIfAborted()

    if (reading.level !== last?.level) {
      unanswered = reading
      showRoom(reading, 'other')
    }

    last = reading

    if (unanswered) {
      await playClosestSongs(unanswered, signal)
    }

    return news
  }
}
