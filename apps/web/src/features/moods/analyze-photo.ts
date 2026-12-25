import type { browserApi } from '@/lib/api/browser'
import { readData } from '@/lib/api/read-data'
import type { Schema } from '@/lib/api/schema-type'
import { sendFile } from '@/lib/api/send-file'

type AnalysisOptions = {
  client: typeof browserApi
  earlier?: Schema<'Reading'> | undefined
  signal?: AbortSignal
}

export function analyzePhoto(photo: Blob, { client, earlier, signal }: AnalysisOptions) {
  return readData(
    client.POST('/api/moods/analysis', {
      params: { query: { level: earlier?.level, new_results: earlier?.new_results } },
      ...sendFile(photo),
      signal,
    }),
  )
}
