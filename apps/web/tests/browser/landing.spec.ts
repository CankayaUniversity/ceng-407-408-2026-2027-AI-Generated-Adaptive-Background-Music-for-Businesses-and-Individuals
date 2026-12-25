import { expect } from '@playwright/test'

import { test } from './english'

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

  const languages = page.getByRole('form', { name: 'Language' })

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
