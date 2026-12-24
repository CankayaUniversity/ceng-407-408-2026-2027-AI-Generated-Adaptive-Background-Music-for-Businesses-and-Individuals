import { expect } from '@playwright/test'

import { test } from './english'

test('the page follows the chosen language', async ({ context, page }) => {
  await page.goto('/home')

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')

  await context.clearCookies()
  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
})

test('the API answers on the address of the web app', async ({ request }) => {
  const response = await request.get('/api/health')

  expect(await response.json()).toEqual({ status: 'ok' })
})

test('the menu opens each page and marks it', async ({ page }) => {
  await page.goto('/home')

  const menu = page.getByRole('navigation', { name: 'Main menu' })

  for (const name of ['Search', 'Generate', 'Library', /^Mood/, 'Home']) {
    await menu.getByRole('link', { name }).click()

    await expect(menu.getByRole('link', { name })).toHaveAttribute('aria-current', 'page')
  }
})

test('a mood bar shows a word from red to green and no number', async ({ page }) => {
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

test('a photo shows a preview, and a wrong file shows a message', async ({ page }) => {
  await page.goto('/mood')

  const field = page.getByLabel(/drop a photo here/i)

  await field.setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('notes'),
  })

  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Choose a JPG, PNG or WebP photo',
  )

  const pixel =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

  await field.setInputFiles({
    name: 'room.png',
    mimeType: 'image/png',
    buffer: Buffer.from(pixel, 'base64'),
  })

  const preview = page.getByAltText('The photo that you chose')

  await expect(preview).toBeVisible()
  await expect(preview).toHaveJSProperty('naturalWidth', 1)

  await page.getByRole('button', { name: 'Remove photo' }).click()
  await expect(field).toBeVisible()
})

test('a tab on the profile shows its own list', async ({ page }) => {
  await page.goto('/profile')

  await expect(page.getByRole('link', { name: 'Make a song' })).toBeVisible()
  await page.getByRole('button', { name: /Followers/ }).click()

  await expect(page.getByRole('radio', { name: 'Followers' })).toBeChecked()
  await expect(page.getByText('People who follow you appear here.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Make a song' })).toBeHidden()
})

test('a sample song plays and stays on the next page', async ({ page }) => {
  await page.goto('/explore')
  await page.getByRole('button', { name: 'First light', exact: true }).click()

  const player = page.getByRole('region', { name: 'Player' })

  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()

  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('link', { name: 'Home' })
    .click()

  await expect(player.getByText('First light')).toBeVisible()
})

test('a liked song is in the library', async ({ page }) => {
  await page.goto('/explore')
  await page.getByRole('button', { name: 'Like: First light' }).click()

  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('link', { name: 'Library' })
    .click()

  await page.getByText('Liked (1)').click()

  await expect(page.getByRole('button', { name: 'First light', exact: true })).toBeVisible()
})
