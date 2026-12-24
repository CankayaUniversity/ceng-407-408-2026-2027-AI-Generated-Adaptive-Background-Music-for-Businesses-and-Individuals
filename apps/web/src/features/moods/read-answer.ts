import { moodAxes, type Mood } from '@/lib/mood'

export type RoomMood = Mood & {
  summary: string
  tags: string[]
  level: string
  new_results: string[]
}

export type Answer = { name: 'done'; mood: RoomMood } | { name: 'failed'; message?: string }

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isRoomMood(value: unknown): value is RoomMood {
  return (
    isObject(value) &&
    moodAxes.every((axis) => typeof value[axis] === 'number') &&
    typeof value.summary === 'string' &&
    isTextList(value.tags) &&
    typeof value.level === 'string' &&
    isTextList(value.new_results)
  )
}

export async function readAnswer(response: Response): Promise<Answer> {
  const body: unknown = await response.json()

  if (response.ok) {
    if (!isRoomMood(body)) {
      throw new TypeError('The mood has a wrong shape')
    }

    return { name: 'done', mood: body }
  }

  const message = isObject(body) && typeof body.message === 'string' ? body.message : undefined

  return { name: 'failed', message }
}
