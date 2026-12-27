import { expect } from '@playwright/test'

import { test } from './english'
import { guest, stateOf } from './people'
import { answerForPlans, openSong, planId } from './plans'
import { songs } from './visitors'

test.describe('a signed-in person', () => {
  test.use({ storageState: stateOf('ece') })

  test('a private song of another person is no page', async ({ page }) => {
    await page.goto(songs.privateOfKule)

    await expect(page.getByRole('heading', { name: 'This page does not exist' })).toBeVisible()
    await expect(page.getByText('Deneme Kaydı')).toBeHidden()

    expect(
      (await page.request.get(`/api${songs.privateOfKule.replace('song', 'songs')}`)).status(),
    ).toBe(404)
  })

  test('the page says when all songs of the day are made', async ({ page }) => {
    await answerForPlans(page, () => Promise.reject(new Error('No song is left')))

    await page.route('**/api/songs/allowance', (route) =>
      route.fulfill({ json: { each_day: 10, left_today: 0, in_line: 0, in_line_at_most: 3 } }),
    )

    await page.goto(`/create?plan=${planId}`)

    await expect(
      page.getByText('You made all your songs for today. New songs tomorrow.').first(),
    ).toBeVisible()

    await openSong(page, 'Song 1')
    await expect(page.getByRole('button', { name: 'Make this song: Song 1' })).toBeDisabled()

    await page.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Plan 5 songs' })).toBeDisabled()
  })
})

test.describe('a guest', () => {
  test.use({ storageState: guest })

  test('the page of a song says that AI made it', async ({ page }) => {
    await page.goto(songs.public)

    await expect(page.getByRole('main').getByText('Made with AI')).toBeVisible()
  })

  test('a private song is no page', async ({ page }) => {
    await page.goto(songs.privateOfKule)

    await expect(page.getByRole('heading', { name: 'This page does not exist' })).toBeVisible()
    await expect(page.getByText('Deneme Kaydı')).toBeHidden()
  })
})
