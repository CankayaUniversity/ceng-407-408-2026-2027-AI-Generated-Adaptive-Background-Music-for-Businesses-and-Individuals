import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import { test } from './english'

const photo = {
  name: 'room.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  ),
}

const mood = {
  valence: 0.4,
  texture: -0.5,
  energy: -0.3,
  activity: 'quiet',
  summary: 'A small warm room.',
  tags: ['warm', 'wooden'],
  level: 'quiet',
  new_results: [],
}

async function choosePhoto(page: Page) {
  await page.locator('input[type="file"]').setInputFiles(photo)
}

const analyzeButton = (page: Page) => page.getByRole('button', { name: 'Analyze mood' })

test.beforeEach(async ({ page }) => {
  await page.goto('/mood')
})

test('the user waits, sees the mood and can go back to the first reading', async ({ page }) => {
  const answer = Promise.withResolvers<void>()

  await page.route('**/api/moods/analysis?*', async (route) => {
    await answer.promise
    await route.fulfill({ json: mood })
  })

  await expect(analyzeButton(page)).toBeDisabled()

  await choosePhoto(page)
  await analyzeButton(page).click()

  await expect(page.getByText('We read the mood of the room')).toBeVisible()
  await expect(analyzeButton(page)).toBeDisabled()

  answer.resolve()

  await expect(page.getByText('A small warm room.')).toBeVisible()
  await expect(page.getByAltText('The photo that you chose')).toBeHidden()

  const reset = page.getByRole('button', { name: 'Go back to the first reading' })
  const firstSlider = page.getByRole('slider').first()

  await expect(reset).toBeDisabled()
  await firstSlider.fill('1')
  await reset.click()
  await expect(firstSlider).toHaveValue('0.4')

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('the page shows the message of a failed reading and keeps the photo', async ({ page }) => {
  await page.route('**/api/moods/analysis?*', (route) =>
    route.fulfill({ status: 422, json: { code: 'unreadable_photo', message: 'Choose another.' } }),
  )

  await choosePhoto(page)
  await analyzeButton(page).click()

  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Choose another.')
  await expect(page.getByAltText('The photo that you chose')).toBeVisible()
  await expect(analyzeButton(page)).toBeEnabled()
})

test('the page helps when there is no connection', async ({ page }) => {
  await page.route('**/api/moods/analysis?*', (route) => route.abort())

  await choosePhoto(page)
  await analyzeButton(page).click()

  await expect(page.getByRole('main').getByRole('alert')).toContainText('Something went wrong')
})
