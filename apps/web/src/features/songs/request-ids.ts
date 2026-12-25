const requestIds = new Map<string, string>()

type Attempt = {
  planId: string
  number: number
  lastSongId: string | undefined
}

export function findRequestId({ planId, number, lastSongId }: Attempt): string {
  const attempt = JSON.stringify([planId, number, lastSongId])
  const requestId = requestIds.get(attempt) ?? crypto.randomUUID()

  requestIds.set(attempt, requestId)

  return requestId
}
