import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'
import { answerForPlans, openSong, planId, type Status } from './plans'

test.use({ storageState: stateOf('ece') })

test('a plan with a missing song counts its rows and makes the right song', async ({ page }) => {
  const waiting: Status = { id: 'song', state: 'waiting', place_in_line: 1, failure: null }

  await answerForPlans(page, () => Promise.resolve(waiting), [1, 2, 4])
  await page.goto(`/create?plan=${planId}`)

  const rows = page.getByRole('list', { name: 'Your song plan' }).locator('details')

  await expect(page.getByText('3 songs, 2 min')).toBeVisible()
  await expect(rows).toHaveCount(3)
  await expect(rows.last().locator('summary')).toHaveText(/^3Song 4/)

  await openSong(page, 'Song 4')

  const sent = page.waitForRequest(`**/api/plans/${planId}/songs/4`)

  await page.getByRole('button', { name: 'Make this song: Song 4' }).click()
  await sent

  await expect(rows).toHaveCount(2)
})
