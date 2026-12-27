import { expect, type Page, type Route } from '@playwright/test'

import type { Schema } from '../../src/lib/api/schema-type'

import { answerForRooms } from './rooms'

export type Status = Pick<Schema<'SongStatus'>, 'id' | 'state' | 'place_in_line' | 'failure'>

export const planId = '11111111-1111-4111-8111-111111111111'

const scores = { valence: 0, energy: 0, texture: 0 }
const time = '2026-12-01T10:00:00Z'

function showSong(number: number, status: Status | undefined): Schema<'PlannedSong'> {
  const title = `Song ${number}`
  const genre = 'jazz'

  return {
    number,
    title,
    description: 'Soft piano and a slow bass.',
    genre,
    tempo: 80,
    tags: [],
    status: status
      ? { ...scores, ...status, title, genre, seconds_left: null, song: null, created_at: time }
      : null,
  }
}

export async function openSong(page: Page, title: string) {
  const row = page
    .getByRole('main')
    .locator('details')
    .filter({
      has: page.getByRole('heading', { name: title, exact: true }),
    })

  await row.locator('summary').click()
  await expect(row.getByRole('textbox')).toBeVisible()
}

export async function answerForPlans(
  page: Page,
  answer: (route: Route) => Promise<Status>,
  numbers: readonly number[] = [1, 2, 3, 4, 5],
) {
  const statuses = new Map<number, Status>()

  const showPlan = (): Schema<'Plan'> => ({
    ...scores,
    id: planId,
    created_at: time,
    state: 'ready',
    failure: null,
    mood_name: null,
    place: null,
    summary: null,
    tags: null,
    wish: '',
    instrumental: true,
    length_ms: 120_000,
    songs: numbers.map((number) => showSong(number, statuses.get(number))),
  })

  await answerForRooms(page)

  await page.route('**/api/songs/allowance', (route) =>
    route.fulfill({ json: { each_day: 10, left_today: 7, in_line: 0, in_line_at_most: 3 } }),
  )

  await page.route(/\/api\/songs(\?|$)/, (route) =>
    route.fulfill({ json: { items: [], next: null } }),
  )

  await page.route('**/api/plans', (route) => route.fulfill({ status: 202, json: showPlan() }))
  await page.route(`**/api/plans/${planId}`, (route) => route.fulfill({ json: showPlan() }))

  await page.route(`**/api/plans/${planId}/songs/*`, async (route) => {
    const number = Number(route.request().url().split('/').at(-1))
    const status = await answer(route)

    statuses.set(number, status)

    await route.fulfill({ status: 202, json: showSong(number, status).status })
  })
}
