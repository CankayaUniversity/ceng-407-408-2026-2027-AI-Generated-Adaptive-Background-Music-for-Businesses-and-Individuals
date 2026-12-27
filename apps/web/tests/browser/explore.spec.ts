import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'

test.use({ storageState: stateOf('kule') })

test('all genres expand in one panel and follow the address', async ({ page }) => {
  await page.goto('/explore')

  const main = page.getByRole('main')
  const filter = main.getByRole('button', { name: /^Filter songs/ })
  const group = main.getByRole('group', { name: 'Song genre' })

  await expect(filter).toHaveAttribute('aria-expanded', 'false')
  await expect(group).toBeHidden()
  await filter.click()
  await expect(group.getByRole('radio')).toHaveCount(17)
  await group.getByRole('radio', { name: 'Jazz' }).check()
  await expect(page).toHaveURL('/explore?genre=jazz')
  await expect(filter).toContainText('Jazz')
  await page.reload()
  await filter.click()
  await expect(group.getByRole('radio', { name: 'Jazz' })).toBeChecked()
  await group.getByRole('radio', { name: 'All' }).check()
  await expect(page).toHaveURL('/explore')
})

test('search and sorting work within a genre and reset together', async ({ page }) => {
  await page.goto('/explore?genre=jazz')

  const main = page.getByRole('main')
  const search = main.getByRole('searchbox', { name: 'Search this selection' })
  const songs = main.getByRole('region', { name: 'Popular songs' })
  const titles = songs.getByRole('heading', { level: 3 })

  await main.getByRole('button', { name: /^Filter songs/ }).click()
  await expect(titles.filter({ hasText: 'Köşe Masası' })).toBeVisible()
  await expect(titles.filter({ hasText: 'Uzun Sofra' })).toBeVisible()
  await search.fill('kose masasi')
  await expect(titles).toHaveText(['Köşe Masası'])
  await search.clear()
  await main.getByRole('button', { name: /^Sort by/ }).click()

  const option = page.getByRole('menuitem', { name: 'Z to A' })
  const drawer = page.getByRole('dialog', { name: 'Sort by' })

  await option.or(drawer.getByRole('button', { name: 'Z to A' })).click()

  await expect(titles.filter({ hasText: /Köşe Masası|Uzun Sofra/ })).toHaveText([
    'Uzun Sofra',
    'Köşe Masası',
  ])

  await search.fill('no such selection')
  await expect(main.getByRole('status')).toContainText('No results')
  await main.getByRole('button', { name: 'Reset filters and sorting' }).click()
  await expect(page).toHaveURL('/explore')
  await expect(search).toBeHidden()
  await main.getByRole('button', { name: /^Filter songs/ }).click()
  await expect(search).toHaveValue('')
  await expect(main.getByRole('button', { name: 'Sort by: Popularity' })).toBeVisible()
  await expect(songs).toBeVisible()
})

test('a song shows listening figures and returns to the filtered selection', async ({ page }) => {
  const address = '/explore?genre=jazz'

  await page.goto(address)

  const main = page.getByRole('main')

  await main.getByRole('link', { name: 'Köşe Masası', exact: true }).first().click()

  const header = main.locator('header').first()

  const similar = main
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'More like this' }) })

  const first = similar.getByRole('listitem').first()

  await expect(header).toContainText('Kule Kahve')
  await expect(header).not.toContainText(/Jazz|beats per minute/)
  await expect(first).toContainText(/\d+ plays?/)
  await expect(first.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}/)
  await header.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page).toHaveURL(address)
})
