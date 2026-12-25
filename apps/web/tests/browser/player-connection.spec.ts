import { expect } from '@playwright/test'

import { test } from './listener'

test('a link without a connection waits and the music goes on', async ({ context, page }) => {
  await page.goto('/profile/kule')

  const player = page.getByRole('region', { name: 'Player' })

  await player.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()

  await context.setOffline(true)
  await page.getByRole('link', { name: 'Help', exact: true }).filter({ visible: true }).click()

  await expect(page.getByText('You have no internet connection.')).toBeVisible()
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()

  await context.setOffline(false)

  await expect(page).toHaveURL('/help')
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()
})
