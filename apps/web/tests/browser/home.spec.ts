import { expect } from '@playwright/test'

import { test } from './english'
import { mainMenu, openPanel, sideLibrary } from './navigation'
import { stateOf } from './people'
import { adminArea } from './visitors'

test.use({ storageState: stateOf('kule') })

const sharedLinks = [
  ['Home', '/home'],
  ['Explore', '/explore'],
  ['Generate', '/create'],
] as const

const menuOfAPhone = [...sharedLinks, ['Mood', '/mood'], ['Library', '/library']] as const

const menuAtTheSide = [...sharedLinks, ['Mood analysis', '/mood']] as const

const accountLinks = [
  ['Kule Kahve @kule', '/profile/kule'],
  ['Listening history', '/history'],
  ['Settings', '/settings'],
  ['Help', '/help'],
] as const

test('each entry of the menu opens its page', async ({ page, viewport }) => {
  const entries = (viewport?.width ?? 0) < 768 ? menuOfAPhone : menuAtTheSide

  await page.goto('/profile/kule')
  await expect(mainMenu(page).getByRole('link')).toHaveCount(entries.length)

  for (const [name, address] of entries) {
    const entry = mainMenu(page).getByRole('link', { name, exact: true })

    await entry.click()

    await expect(page).toHaveURL(address)
    await expect(entry).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
})

test('the profile card opens with the account menu without a separate entrance', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/home')

  const panel = await openPanel(page, 'Account menu')
  const profile = panel.getByRole('link', { name: accountLinks[0][0], exact: true })

  await expect(profile).toHaveCSS('animation-name', 'none')
})

test('the account menu opens the profile, history, settings and help', async ({ page }) => {
  await page.goto('/home')

  for (const [name, address] of accountLinks) {
    const panel = await openPanel(page, 'Account menu')

    await expect(panel.getByRole('link')).toHaveCount(accountLinks.length)
    await expect(panel.getByRole('link', { name: 'Administration' })).toHaveCount(0)
    await panel.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(address)
    await expect(panel).toBeHidden()
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
  }
})

for (const [person, address] of [
  ['ada', adminArea],
  ['mert', `${adminArea}/reports`],
] as const) {
  test.describe(`the account menu of ${person}`, () => {
    test.use({ storageState: stateOf(person) })

    test('opens the administration page for the role', async ({ page }) => {
      await page.goto('/home')

      const panel = await openPanel(page, 'Account menu')
      const link = panel.getByRole('link', { name: 'Administration' })

      await expect(link).toHaveAttribute('href', adminArea)
      await link.click()
      await expect(page).toHaveURL(address)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
    })
  })
}

test('the notification panel opens all notifications', async ({ page }) => {
  await page.goto('/home')

  const panel = await openPanel(page, 'Notifications')

  await panel.getByRole('link', { name: 'See all', exact: true }).click()
  await expect(page).toHaveURL('/notifications')
  await expect(panel).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible()
})

test('the page is at the same place after a step back', async ({ page, viewport }) => {
  await page.goto('/home')

  const content = page.getByRole('main')
  const lastCard = content.locator('section').last()

  await expect(content.getByRole('heading', { name: 'Your songs' })).toBeVisible()
  await expect(lastCard).not.toBeInViewport()

  await lastCard.scrollIntoViewIfNeeded()
  await expect(lastCard).toBeInViewport()

  const area = (viewport?.width ?? 0) < 768 ? mainMenu(page) : sideLibrary(page)

  await area.getByRole('link', { name: 'Library', exact: true }).click()

  await expect(page).toHaveURL('/library')
  await expect(page.getByRole('heading', { level: 1, name: 'Library' })).toBeInViewport()

  await page.goBack()

  await expect(page).toHaveURL('/home')
  await expect(lastCard).toBeInViewport()
})
