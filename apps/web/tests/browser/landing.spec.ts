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
