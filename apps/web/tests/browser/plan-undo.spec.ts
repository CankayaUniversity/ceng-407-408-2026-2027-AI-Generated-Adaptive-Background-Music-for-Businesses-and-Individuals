import { expect } from '@playwright/test'

import { test } from './english'
import { openPanel } from './navigation'
import { stateOf } from './people'
import { answerForPlans, openSong, planId } from './plans'

test.use({ storageState: stateOf('ece') })

test('undo brings a song back after the person left the plan', async ({ page }) => {
  await answerForPlans(page, () => Promise.reject(new Error('No song is made here')))
  await page.goto(`/create?plan=${planId}`)

  await openSong(page, 'Song 2')

  await expect(async () => {
    await page.getByRole('button', { name: 'Remove from the plan: Song 2' }).click()
    await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible({ timeout: 1000 })
  }).toPass()

  const account = await openPanel(page, 'Account menu')

  await account.getByRole('link', { name: 'Help', exact: true }).click()
  await expect(page).toHaveURL('/help')

  await page.getByRole('button', { name: 'Undo' }).click()
  await page.goBack()

  await expect(page.getByRole('heading', { name: /^Song \d$/ })).toHaveCount(5)
})
