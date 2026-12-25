import { backgroundApi, browserApi } from '../api/browser'
import { ApiProblem, ConnectionProblem } from '../api/problem'
import { readData } from '../api/read-data'

import type { Song } from './song'

export type Answer<Data> = { kind: 'done'; data: Data } | { kind: 'failed' }

function findSong(id: string) {
  return { params: { path: { song_id: id } } }
}

async function waitForAnswer<Data>(request: Promise<Data>): Promise<Answer<Data>> {
  try {
    return { kind: 'done', data: await request }
  } catch (problem) {
    if (problem instanceof ApiProblem || problem instanceof ConnectionProblem) {
      return { kind: 'failed' }
    }

    throw problem
  }
}

export function findAudioAddress(songId: string): string {
  return `/api/songs/${songId}/audio`
}

export function findDownloadAddress(songId: string): string {
  return `/api/songs/${songId}/download`
}

export async function saveLike(songId: string, isLiked: boolean): Promise<void> {
  if (isLiked) {
    await browserApi.PUT('/api/songs/{song_id}/like', findSong(songId))
  } else {
    await browserApi.DELETE('/api/songs/{song_id}/like', findSong(songId))
  }
}

export function countPlay(songId: string): Promise<Answer<unknown>> {
  return waitForAnswer(backgroundApi.POST('/api/plays', { body: { song_id: songId } }))
}

export function findSimilarSongs(songId: string): Promise<Answer<Song[]>> {
  return waitForAnswer(
    readData(backgroundApi.GET('/api/songs/{song_id}/similar', findSong(songId))),
  )
}
