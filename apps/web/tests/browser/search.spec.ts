import { expect } from '@playwright/test'

import { test } from './english'
import { openPanel } from './navigation'
import { stateOf } from './people'
import { playlists } from './visitors'

test.use({ storageState: stateOf('kule') })

test('search stays on the page and restores focus and recent searches', async ({ page }) => {
  await page.goto('/home')

  const trigger = page.getByRole('banner').getByRole('button', { name: /^Search,/ })
  const dialog = await openPanel(page, 'Search')
  const field = dialog.getByRole('searchbox', { name: 'What do you want to hear?' })

  await expect(field).toBeFocused()
  await field.fill('  kule  ')
  await field.press('Enter')
  await expect(field).toHaveValue('kule')
  await expect(page).toHaveURL('/home')
  await field.press('Escape')
  await expect(trigger).toBeFocused()

  await page.keyboard.press('Control+k')
  await expect(field).toBeFocused()
  await field.press('ArrowDown')
  await expect(dialog.getByRole('button', { name: 'kule', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(field).toHaveValue('kule')
  await dialog.getByRole('radio', { name: 'People' }).check()
  await expect(dialog.getByRole('link', { name: /@kule$/ })).toBeVisible()
  await field.press('ArrowDown')
  await expect(dialog.getByRole('link').first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL('/profile/kule')
})

test('a playlist result opens from the library search panel', async ({ page }) => {
  await page.goto('/library')

  const dialog = await openPanel(page, 'Search')

  await dialog.getByRole('searchbox').fill('Yeni Liste')
  await dialog.getByRole('radio', { name: 'Playlists' }).check()
  await dialog.getByRole('link', { name: /^Yeni Liste/ }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(playlists.emptyOfKule)
  await expect(page.getByRole('heading', { level: 1, name: 'Yeni Liste' })).toBeVisible()
})

test('live results play a song without changing the page', async ({ page }) => {
  await page.goto('/home')

  const dialog = await openPanel(page, 'Search')

  await dialog.getByRole('searchbox').fill('kule')

  await dialog
    .getByRole('button', { name: /^Play: / })
    .first()
    .click()

  await expect(dialog).toBeHidden()

  const player = page.getByRole('region', { name: 'Player', exact: true })

  await expect(player.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  await expect(page).toHaveURL('/home')
})
