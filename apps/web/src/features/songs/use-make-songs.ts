import { useState } from 'react'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { findRequestId } from './request-ids'

export type ChosenSong = {
  song: Schema<'PlannedSong'>
  description: string
}

export function useMakeSongs(planId: string, reload: () => Promise<unknown>) {
  const { showProblem } = useMessages()
  const [sent, setSent] = useState<readonly number[]>([])
  const make = api.useMutation('post', '/api/plans/{plan_id}/songs/{number}')

  async function makeSong({ song: { number, status }, description }: ChosenSong) {
    await make.mutateAsync({
      params: { path: { plan_id: planId, number } },
      body: {
        request_id: findRequestId({ planId, number, lastSongId: status?.id }),
        description: description.trim(),
      },
    })
  }

  async function makeSongs(songs: readonly ChosenSong[]) {
    const numbers = songs.map(({ song }) => song.number)

    setSent((current) => [...current, ...numbers])

    try {
      for (const song of songs) {
        await makeSong(song)
      }
    } catch (problem) {
      showProblem(problem)
    }

    await reload()
    setSent((current) => current.filter((number) => !numbers.includes(number)))
  }

  return { sent, makeSongs }
}
