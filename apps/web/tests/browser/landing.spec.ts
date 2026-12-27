import { expect } from '@playwright/test'

import { test } from './english'

test('a guest can explore moods by touch or keyboard', async ({ page }) => {
  await page.goto('/')

  const examples = page.getByRole('radiogroup', { name: 'Pick a mood for the café' })
  const calm = examples.getByRole('radio', { name: 'Calm' })

  await expect(examples.getByRole('radio', { name: 'Warm' })).toBeChecked()
  await calm.click()
  await expect(examples.getByText(/First light/)).toBeVisible()
  await calm.press('ArrowRight')
  await expect(examples.getByText(/First light/)).toBeHidden()
  await expect(examples.getByText(/lunch crowd/)).toBeVisible()
})

test('a guest can read about photos before signing up', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'FAQ' }).click()
  await page.getByText('Do I need a photo?').click()
  await expect(page.getByText(/Zonedio does not keep it/)).toBeVisible()
  await page.getByRole('link', { name: 'Start now' }).first().click()
  await expect(page).toHaveURL('/sign-up')
})

test('the guide actions fit a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.getByRole('button', { name: 'How it works' }).click()

  const dialog = page.getByRole('dialog')

  await expect(dialog.getByRole('button', { name: 'Back' })).toBeInViewport({ ratio: 1 })
  await expect(dialog.getByRole('button', { name: 'Continue' })).toBeInViewport({ ratio: 1 })
})

test('the start page menu goes to a section', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation').getByRole('link', { name: 'Places' }).click()

  await expect(page.getByRole('heading', { name: 'A sound for each place' })).toBeInViewport()
})

test('the logo goes to the start page', async ({ page }) => {
  await page.goto('/help')
  await page.getByRole('link', { name: 'Zonedio' }).first().click()

  await expect(page).toHaveURL('/')
})

test('the guide goes step by step', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'How it works' }).click()

  for (let step = 1; step < 7; step += 1) {
    await page.getByRole('button', { name: 'Continue' }).click()
  }

  await expect(page.getByRole('dialog').getByRole('link', { name: 'Start now' })).toBeVisible()
})

test('a visitor changes the language and it stays', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Zonedio | Mood music')

  const languages = page.getByRole('banner').getByRole('form', { name: 'Language' })

  await languages.getByRole('button', { name: 'Türkçe' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  await expect(page).toHaveTitle('Zonedio | Ortam müziği')

  await page.goto('/login')
  await expect(page).toHaveTitle('Giriş yap | Zonedio')
  await expect(page.getByRole('heading', { level: 1, name: 'Giriş yap' })).toBeVisible()

  await page.goto('/')

  await page.getByRole('form', { name: 'Dil' }).getByRole('button', { name: 'English' }).click()

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Music that fits')
})

test('the logo stays in place across the start page and legal pages', async ({ page }) => {
  const header = page.getByRole('banner')
  const logo = header.getByRole('img', { name: 'Zonedio' })

  await page.goto('/')
  await expect(logo).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const start = await logo.boundingBox()

  for (const address of ['/privacy', '/terms']) {
    await page.goto(address)
    await expect(logo).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    expect(await logo.boundingBox()).toEqual(start)
  }

  await header.getByRole('link', { name: 'Places' }).click()
  await expect(page.locator('#venues')).toBeInViewport()
})

test('the legal links fit on one line with language in the header', async ({ page }) => {
  await page.goto('/')

  const footer = page.getByRole('contentinfo')

  await expect(footer.getByRole('form')).toHaveCount(0)
  await expect(page.getByRole('banner').getByRole('button', { name: 'Türkçe' })).toBeVisible()

  for (const width of [320, 375, 768, 1060, 1440]) {
    await page.setViewportSize({ width, height: 812 })
    const size = await footer.boundingBox()

    expect(size?.height).toBeLessThanOrEqual(52)
    expect(await footer.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  }
})
