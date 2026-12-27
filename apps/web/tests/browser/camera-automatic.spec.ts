import { expect, type Page } from '@playwright/test'

import { test } from './english'
import { openOptions } from './options'
import { stateOf } from './people'
import { openMoodPage, quietRoom, savePhotoConsent } from './rooms'

test.use({ storageState: stateOf('ece') })

const busy = { ...quietRoom, name: 'Loud joy', summary: 'A full loud room.', activity: 'busy' }

async function startAutomaticMode(page: Page, readings: object[] = [quietRoom]) {
  const photos = { sent: 0, addresses: new Array<string>() }

  await page.route('**/api/moods/analysis*', async (route) => {
    photos.addresses.push(route.request().url())
    await route.fulfill({ json: readings[Math.min(photos.sent, readings.length - 1)] })
    photos.sent += 1
  })

  await page.clock.install()
  await openMoodPage(page)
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

  await openOptions(page)
  await page.getByRole('slider').first().fill('1')
  await page.keyboard.press('Escape')

  await expect(page.getByText('Automatic mode is on.')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Show another room' })).toBeVisible()
})

test('automatic mode is off after the camera stops', async ({ page }) => {
  await startAutomaticMode(page)

  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.getByRole('button', { name: 'Show another room' }).click()
  await page.getByRole('button', { name: 'Start camera' }).click()

  await expect(page.getByRole('button', { name: 'Start automatic mode' })).toBeVisible()
})

test('the mood changes only when the level of the room changes', async ({ page }) => {
  const waiting = { ...busy, new_results: ['busy'] }
  const changed = { ...busy, level: 'busy' }
  const photos = await startAutomaticMode(page, [quietRoom, waiting, changed])

  await page.clock.runFor(21_000)
  await expect.poll(() => photos.sent).toBe(2)
  await expect(page.getByText('A small warm room.')).toBeVisible()

  await page.clock.runFor(21_000)
  await expect(page.getByText('A full loud room.')).toBeVisible()

  expect(photos.addresses[2]).toContain('level=quiet&new_results=busy')
})

test('the camera stays visible on other pages and stops there', async ({ page }) => {
  await page.route('**/api/moods/analysis*', (route) => route.fulfill({ json: quietRoom }))
  await openMoodPage(page)
  await page.getByRole('radio', { name: 'Camera' }).check()
  await page.getByRole('button', { name: 'Start camera' }).click()
  await page.getByRole('button', { name: 'Start automatic mode' }).click()

  const watch = page.getByRole('complementary', { name: 'Automatic mode is on' })

  await expect(watch).toBeVisible()
  await page.getByRole('link', { name: 'Home' }).first().click()
  await page.waitForURL('**/home')

  await watch.getByRole('button', { name: 'Stop the camera' }).click()
  await expect(watch).toBeHidden()
})

test.describe('a person whose photo consent ends', () => {
  test.use({ storageState: stateOf('kule') })

  test('is asked again after the next automatic photo', async ({ page }) => {
    const agree = page.getByRole('button', { name: 'I agree' })

    await savePhotoConsent(page, false)
    await page.goto('/mood')

    await expect(agree).toBeVisible()

    await page.getByRole('radio', { name: 'Camera' }).check()

    const reloaded = page.waitForResponse('**/mood?_rsc=*')

    await agree.click()
    await (await reloaded).finished()

    await page.getByRole('button', { name: 'Start camera' }).click()
    await savePhotoConsent(page, false)
    await page.getByRole('button', { name: 'Start automatic mode' }).click()

    await expect(agree).toBeVisible()
  })
})
