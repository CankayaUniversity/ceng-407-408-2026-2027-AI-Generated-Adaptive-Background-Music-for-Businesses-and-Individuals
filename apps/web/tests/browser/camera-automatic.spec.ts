import { expect, type Page } from '@playwright/test'

import { test } from './english'

const mood = {
  valence: 0.4,
  texture: -0.5,
  energy: -0.3,
  activity: 'quiet',
  summary: 'A small warm room.',
  tags: ['warm'],
}

async function startAutomaticMode(page: Page) {
  const photos = { sent: 0 }

  await page.route('**/api/moods/analysis', async (route) => {
    photos.sent += 1
    await route.fulfill({ json: mood })
  })

  await page.clock.install()
  await page.goto('/mood')
  await page.getByRole('radio', { name: 'Camera' }).check()
  await page.getByRole('button', { name: 'Start camera' }).click()
  await page.getByRole('button', { name: 'Start automatic mode' }).click()

  await expect(page.getByText('A small warm room.')).toBeVisible()

  return photos
}

test('automatic mode takes a new photo after each interval until it stops', async ({ page }) => {
  const photos = await startAutomaticMode(page)

  await expect(page.getByText('Automatic mode is on.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Take photo' })).toBeDisabled()

  await page.clock.runFor(21_000)
  await expect.poll(() => photos.sent).toBe(2)

  await page.getByRole('button', { name: 'Stop automatic mode' }).click()
  await page.clock.runFor(60_000)

  expect(photos.sent).toBe(2)
})

test('a choice of the user stops automatic mode', async ({ page }) => {
  await startAutomaticMode(page)

  await page.getByRole('slider').first().fill('1')

  await expect(page.getByRole('button', { name: 'Start automatic mode' })).toBeVisible()
})

test('automatic mode is off after the camera stops', async ({ page }) => {
  await startAutomaticMode(page)

  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.getByRole('button', { name: 'Start camera' }).click()

  await expect(page.getByRole('button', { name: 'Start automatic mode' })).toBeVisible()
})
