import { readAnswer, type Answer } from './read-answer'

const longestWait = 30_000

export async function analyzePhoto(photo: Blob, signal: AbortSignal): Promise<Answer> {
  try {
    const response = await fetch('/api/moods/analysis', {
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
