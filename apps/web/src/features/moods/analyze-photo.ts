import { readAnswer, type Answer, type RoomMood } from './read-answer'

const longestWait = 30_000

function writeAddress(earlier: RoomMood | undefined) {
  const room = new URLSearchParams()

  if (earlier) {
    room.set('level', earlier.level)
    earlier.new_results.forEach((result) => room.append('new_results', result))
  }

  return `/api/moods/analysis?${room}`
}

export async function analyzePhoto(
  photo: Blob,
  signal: AbortSignal,
  earlier?: RoomMood,
): Promise<Answer> {
  try {
    const response = await fetch(writeAddress(earlier), {
      method: 'POST',
      body: photo,
      signal: AbortSignal.any([signal, AbortSignal.timeout(longestWait)]),
    })

    return await readAnswer(response)
  } catch (error) {
    if (!signal.aborted) {
      reportError(error)
    }

    return { name: 'failed' }
  }
}
