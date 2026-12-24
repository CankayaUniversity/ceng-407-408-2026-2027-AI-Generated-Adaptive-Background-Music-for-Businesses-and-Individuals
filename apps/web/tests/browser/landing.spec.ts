import { expect } from '@playwright/test'

import { test } from './english'

test('the start page menu goes to a section', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation').getByRole('link', { name: 'Places' }).click()

  await expect(page.getByRole('heading', { name: 'A sound for each place' })).toBeInViewport()
})

test('the logo goes to the start page', async ({ page }) => {
  await page.goto('/home')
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
