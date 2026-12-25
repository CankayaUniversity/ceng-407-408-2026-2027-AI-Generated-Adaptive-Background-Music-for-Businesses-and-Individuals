import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'
import { answerForPlans, planId } from './plans'
import { answerForRooms } from './rooms'

test.use({ storageState: stateOf('ece') })

const waiting = { id: 'song', state: 'waiting', place_in_line: 1, failure: null }

test('a mood bar shows a word from red to green and no number', async ({ page }) => {
  await answerForRooms(page)
  await page.goto('/create')

  const valence = page.getByRole('slider', { name: 'Valence' })
  const card = page.getByRole('region').or(page.locator('section')).filter({ has: valence }).first()

  const word = (name: string) => card.getByText(name, { exact: true }).first()

  await expect(valence).toHaveAttribute('aria-valuetext', 'Neutral')

  await expect(async () => {
    await valence.fill('0')
    await valence.fill('-1')
    await expect(valence).toHaveAttribute('aria-valuetext', 'Sad', { timeout: 1000 })
  }).toPass()

  await expect(word('Sad')).toHaveCSS('color', 'rgb(198, 40, 40)')

  await valence.fill('1')
  await expect(word('Joyful')).toHaveCSS('color', 'rgb(21, 122, 60)')

  await expect(card).not.toContainText(/\d[.,]\d|→|—/)
})

test('a starting point moves the three bars', async ({ page }) => {
  await answerForRooms(page)
  await page.goto('/create')
  await page.getByRole('button', { name: 'Lunch rush' }).click()

  await expect(page.getByRole('slider', { name: 'Valence' })).toHaveAttribute(
    'aria-valuetext',
    'Joyful',
  )

  await expect(page.getByRole('slider', { name: 'Energy' })).toHaveAttribute(
    'aria-valuetext',
    'Energetic',
  )

  await expect(page.getByRole('slider', { name: 'Texture' })).toHaveAttribute(
    'aria-valuetext',
    'Mixed',
  )
})

test('the plan has five songs that stay after a reload', async ({ page }) => {
  await answerForPlans(page, async () => waiting)
  await page.goto('/create')
  await page.getByRole('button', { name: 'Plan 5 songs' }).click()

  await expect(page).toHaveURL(`/create?plan=${planId}`)
  await expect(page.getByRole('heading', { name: /^Song \d$/ })).toHaveCount(5)

  await page.reload()
  await expect(page.getByRole('heading', { name: /^Song \d$/ })).toHaveCount(5)

  await page.getByRole('button', { name: 'Remove from the plan: Song 2' }).click()
  await expect(page.getByRole('heading', { name: 'Song 2' })).toBeHidden()

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('heading', { name: 'Song 2' })).toBeVisible()

  await expect
    .poll(() =>
      page.evaluate(
        () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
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
  await page.getByRole('button', { name: 'Make this song: Song 1' }).click()

  await expect(page.getByText('Describe the sound instead')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again: Song 1' })).toBeEnabled()
})
