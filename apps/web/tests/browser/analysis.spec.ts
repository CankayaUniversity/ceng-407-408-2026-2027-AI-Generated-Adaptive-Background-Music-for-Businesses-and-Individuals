import { expect, type Page } from '@playwright/test'

import { expectAccessWhenStill } from './access'
import { test } from './english'
import { openOptions } from './options'
import { stateOf } from './people'
import { photo } from './photo'
import { openMoodPage, quietRoom } from './rooms'

async function choosePhoto(page: Page) {
  await page.locator('input[type="file"]').setInputFiles(photo)
}

test.use({ storageState: stateOf('ece') })

const analyzeButton = (page: Page) => page.getByRole('button', { name: 'Analyze mood' })

test.beforeEach(({ page }) => openMoodPage(page))

const chosenPhoto = (page: Page) =>
  page.getByAltText('The photo that you chose').filter({ visible: true })

test('the user waits, sees the mood and can go back to the first reading', async ({ page }) => {
  const answer = Promise.withResolvers<void>()

  await page.route('**/api/moods/analysis', async (route) => {
    await answer.promise
    await route.fulfill({ json: quietRoom })
  })

  await expect(analyzeButton(page)).toBeDisabled()

  await choosePhoto(page)
  await analyzeButton(page).click()

  await expect(page.getByRole('heading', { name: 'We read the mood of the room' })).toBeVisible()
  await expect(analyzeButton(page)).toBeHidden()

  answer.resolve()

  await expect(page.getByRole('heading', { name: 'Warm calm' })).toBeVisible()
  await expect(page.getByText('A small warm room.')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'instrumental' })).toBeVisible()
  await expect(chosenPhoto(page)).toBeVisible()

  await openOptions(page)

  const reset = page.getByRole('button', { name: 'Go back to the first reading' })
  const firstSlider = page.getByRole('slider').first()

  await expect(reset).toBeDisabled()
  await firstSlider.fill('1')
  await reset.click()
  await expect(firstSlider).toHaveValue('0.4')

  await expectAccessWhenStill(page)
})

test('the page shows the message of a failed reading and keeps the photo', async ({ page }) => {
  await page.route('**/api/moods/analysis', (route) =>
    route.fulfill({ status: 422, json: { code: 'unreadable_photo', message: 'Choose another.' } }),
  )

  await choosePhoto(page)
  await analyzeButton(page).click()

  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Choose another.')
  await expect(page.getByAltText('The photo that you chose')).toBeVisible()
  await expect(analyzeButton(page)).toBeEnabled()
})

test('the page helps when there is no connection', async ({ page }) => {
  await page.route('**/api/moods/analysis', (route) => route.abort())

  await choosePhoto(page)
  await analyzeButton(page).click()

  await expect(page.getByRole('main').getByRole('alert')).toContainText('No connection')
})

test('a photo shows a preview, and a wrong file shows a message', async ({ page }) => {
  const field = page.getByLabel(/drop a photo here/i)

  await field.setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('notes'),
  })

  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Choose a JPG, PNG or WebP photo',
  )

  await field.setInputFiles(photo)

  const preview = page.getByAltText('The photo that you chose')

  await expect(preview).toBeVisible()
  await expect(preview).toHaveJSProperty('naturalWidth', 1)

  await page.getByRole('button', { name: 'Remove photo' }).click()
  await expect(field).toBeVisible()
})

test('the page asks before the first photo and offers words', async ({ page }) => {
  await expect(page.getByLabel(/drop a photo here/i)).toBeVisible()

  await page.unroute('**/api/users/me')
  await page.reload()

  await expect(page.getByText('example.com')).toBeVisible()
  await expect(page.getByLabel(/drop a photo here/i)).toBeHidden()

  await page.getByRole('button', { name: 'Describe in words' }).click()
  await expect(page.getByRole('textbox', { name: 'Describe the room' })).toBeVisible()
})
