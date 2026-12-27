import { expect, type Page } from '@playwright/test'

import { test } from './english'
import { openOptions } from './options'
import { stateOf } from './people'
import { photo } from './photo'
import { openMoodPage, quietRoom } from './rooms'

test.use({ storageState: stateOf('ece') })

const analyzeButton = (page: Page) => page.getByRole('button', { name: 'Analyze mood' })

const chosenPhoto = (page: Page) =>
  page.getByAltText('The photo that you chose').filter({ visible: true })

test.beforeEach(async ({ page }) => {
  await openMoodPage(page)
  await page.route('**/api/moods/analysis', (route) => route.fulfill({ json: quietRoom }))
  await page.locator('input[type="file"]').setInputFiles(photo)
  await analyzeButton(page).click()

  await expect(page.getByRole('heading', { name: 'Warm calm' })).toBeVisible()
  await expect(chosenPhoto(page)).toBeVisible()
})

test('the kind of place is the first tag of the result', async ({ page }) => {
  const tags = page.getByRole('listitem').filter({ hasText: /^(Tea garden|warm|wooden)$/ })

  await expect(tags.filter({ visible: true })).toHaveText(['Tea garden', 'warm', 'wooden'])
})

test('the photo goes away when the user shows another room', async ({ page }) => {
  await page.getByRole('button', { name: 'Show another room' }).click()

  await expect(analyzeButton(page)).toBeDisabled()
  await expect(chosenPhoto(page)).toBeHidden()
})

test('the photo goes away when the user plans songs with the chosen options', async ({ page }) => {
  const answer = Promise.withResolvers<void>()
  const wishes = new Array<unknown>()

  await page.route('**/api/plans', async (route) => {
    wishes.push(route.request().postDataJSON())
    await answer.promise
    await route.abort()
  })

  await openOptions(page)
  await page.getByRole('radio', { name: 'With vocals' }).check()
  await page.getByRole('radio', { name: '3 min' }).check()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Plan 5 songs for this mood' }).click()

  await expect(page.getByRole('heading', { name: 'We plan your songs' })).toBeVisible()
  await expect(chosenPhoto(page)).toBeHidden()

  answer.resolve()

  await expect(page.getByRole('heading', { name: 'Warm calm' })).toBeVisible()
  await expect(chosenPhoto(page)).toBeHidden()

  expect(wishes).toEqual([
    {
      valence: 0.4,
      texture: -0.5,
      energy: -0.3,
      mood_name: 'Warm calm',
      place: 'Tea garden',
      summary: 'A small warm room.',
      tags: ['warm', 'wooden'],
      instrumental: false,
      length_ms: 180_000,
    },
  ])
})
