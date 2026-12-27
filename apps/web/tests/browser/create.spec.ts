import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'
import { answerForPlans, openSong, planId } from './plans'

test.use({ storageState: stateOf('ece') })

const waiting = { id: 'song', state: 'waiting', place_in_line: 1, failure: null }

test('the plan has five songs that stay after a reload', async ({ page }) => {
  await answerForPlans(page, async () => waiting)
  await page.goto('/create')
  await page.getByRole('button', { name: 'Plan 5 songs' }).click()

  await expect(page).toHaveURL(`/create?plan=${planId}`)
  await expect(page.getByRole('heading', { name: /^Song \d$/ })).toHaveCount(5)

  await page.reload()
  await expect(page.getByRole('heading', { name: /^Song \d$/ })).toHaveCount(5)

  await openSong(page, 'Song 2')
  await page.getByRole('button', { name: 'Remove from the plan: Song 2' }).click()
  await expect(page.getByRole('heading', { name: 'Song 2' })).toBeHidden()

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('heading', { name: 'Song 2' })).toBeVisible()

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              ({ effect, playState }) =>
                playState === 'running' && effect?.getTiming().iterations !== Infinity,
            ).length,
      ),
    )
    .toBe(0)

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('a second try after a lost connection sends the same request id', async ({ page }) => {
  const requests = new Array<string | null>()

  await answerForPlans(page, async (route) => {
    requests.push(route.request().postData())

    return waiting
  })

  await page.route(
    `**/api/plans/${planId}/songs/1`,
    async (route) => {
      requests.push(route.request().postData())
      await route.abort()
    },
    { times: 1 },
  )

  await page.goto(`/create?plan=${planId}`)

  await openSong(page, 'Song 1')

  const make = page.getByRole('button', { name: 'Make this song: Song 1' })

  await make.click()
  await expect(page.getByText('No connection')).toBeVisible()

  await make.click()
  await expect(page.getByText('Your song is next')).toBeVisible()

  expect(requests).toHaveLength(2)
  expect(requests[0]).toContain('request_id')
  expect(requests[1]).toBe(requests[0])
})

for (const { state, place, words } of [
  { state: 'waiting', place: 3, words: '2 songs are before yours' },
  { state: 'working', place: null, words: 'Making your song' },
]) {
  test(`a person reads "${words}"`, async ({ page }) => {
    await answerForPlans(page, async () => ({ ...waiting, state, place_in_line: place }))
    await page.goto(`/create?plan=${planId}`)
    await openSong(page, 'Song 1')
    await page.getByRole('button', { name: 'Make this song: Song 1' }).click()

    await expect(page.getByText(words)).toBeVisible()
  })
}

test('a song that did not work out shows the reason and another button', async ({ page }) => {
  await answerForPlans(page, async () => ({
    ...waiting,
    state: 'failed',
    place_in_line: null,
    failure: 'artist_name',
  }))

  await page.goto(`/create?plan=${planId}`)
  await openSong(page, 'Song 1')
  await page.getByRole('button', { name: 'Make this song: Song 1' }).click()

  await expect(page.getByText('Describe the sound instead')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again: Song 1' })).toBeEnabled()
})

test('a person changes the wishes of a plan and comes back to it', async ({ page }) => {
  await answerForPlans(page, async () => waiting)
  await page.goto(`/create?plan=${planId}`)

  await page.getByRole('button', { name: 'Change', exact: true }).click()
  await expect(page).toHaveURL('/create')

  await expect(
    page.getByRole('heading', { name: 'What should the music feel like?' }),
  ).toBeVisible()

  await page.goBack()

  await expect(page.getByRole('heading', { name: /^Song \d$/ })).toHaveCount(5)
})
