import createClient from 'openapi-fetch'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  announceChange,
  announceChanges,
  listenForChanges,
} from '../../src/lib/api/announce-change'
import { findPlaces, placesToReload, type Place } from '../../src/lib/api/changes'
import type { paths } from '../../src/lib/api/schema'

const params = { path: { song_id: 'a1' } }
const hear = vi.fn<(places: readonly Place[]) => void>()
let stop: () => void

function makeClient(status: number) {
  const client = createClient<paths>({
    baseUrl: 'http://localhost',
    fetch: () => Promise.resolve(new Response(null, { status })),
  })

  client.use(announceChanges)

  return client
}

beforeEach(() => {
  hear.mockReset()
  stop = listenForChanges((change) => hear(findPlaces(placesToReload, change)))
})

afterEach(() => stop())

test('a like loads the liked songs again', async () => {
  await makeClient(204).PUT('/api/songs/{song_id}/like', { params })

  expect(hear).toHaveBeenCalledExactlyOnceWith(['/api/songs/liked'])
})

test('a refused change and a read load nothing again', async () => {
  await makeClient(404).PUT('/api/songs/{song_id}/like', { params })
  await makeClient(204).GET('/api/songs/{song_id}', { params })

  expect(hear).not.toHaveBeenCalled()
})

test('a finished song loads the own songs and the notifications again', () => {
  announceChange('song ready')

  expect(hear.mock.lastCall?.[0]).toEqual(
    expect.arrayContaining(['/api/songs', '/api/songs/allowance', '/api/notifications/count']),
  )
})

test.each([
  'post /api/songs',
  'post /api/songs/{song_id}/again',
  'post /api/plans/{plan_id}/songs/{number}',
] as const)('%s loads the notifications again, because a song can fail at once', (change) => {
  expect(placesToReload[change]).toContain('/api/notifications/count')
})

test('cleared notifications leave the list and the number of unread ones', () => {
  expect(placesToReload['delete /api/notifications']).toEqual([
    '/api/notifications',
    '/api/notifications/count',
  ])
})

test('nobody hears a change after the end', () => {
  stop()
  announceChange('song ready')

  expect(hear).not.toHaveBeenCalled()
})

test('a changed or deleted song is new in its plan and in the numbers of the profile', () => {
  const places: readonly Place[] = ['/api/plans/{plan_id}', 'page']

  expect(placesToReload['patch /api/songs/{song_id}']).toEqual(expect.arrayContaining([...places]))
  expect(placesToReload['delete /api/songs/{song_id}']).toEqual(expect.arrayContaining([...places]))
})

test('the public pages know nothing about the admin area', () => {
  expect(JSON.stringify(placesToReload)).not.toContain('admin')
})
