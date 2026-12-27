import { expect } from '@playwright/test'

import { test } from './english'
import { mainMenu, openPanel } from './navigation'
import { stateOf } from './people'

test.use({ storageState: stateOf('kule') })

const themeButton = 'Switch between light and dark'

test('the page stays visible through both theme changes after navigating home', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
  await page.goto('/explore')
  await mainMenu(page).getByRole('link', { name: 'Home', exact: true }).click()
  await expect(page).toHaveURL('/home')
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()

  const root = page.locator('html')
  const toggle = page.getByRole('button', { name: themeButton })

  for (const theme of ['dark', 'light']) {
    await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'))
    await toggle.click()

    const opacity = await page.waitForFunction(() => {
      const element = document.documentElement
      const name = getComputedStyle(element).viewTransitionName
      const circle = getComputedStyle(element, `::view-transition-new(${name})`).clipPath

      return (
        circle.startsWith('circle(') &&
        getComputedStyle(element, `::view-transition-group(${name})`).opacity
      )
    })

    expect(await opacity.jsonValue()).toBe('1')
    await expect(root).toHaveCSS('color-scheme', theme)
  }

  await expect(root).not.toHaveAttribute('data-reveal')
})

test('the chosen theme survives a reload and can follow the device again', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.goto('/home')

  const root = page.locator('html')
  const toggle = page.getByRole('button', { name: themeButton })

  await expect(root).toHaveCSS('color-scheme', 'light dark')
  await toggle.click()
  await expect(root).toHaveCSS('color-scheme', 'dark')
  await page.reload()
  await expect(root).toHaveCSS('color-scheme', 'dark')

  const panel = await openPanel(page, 'Account menu')

  await expect(panel.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await panel.getByRole('radio', { name: 'Device' }).check()
  await expect(root).toHaveCSS('color-scheme', 'light dark')

  const before = await root.evaluate((element) =>
    getComputedStyle(element).getPropertyValue('--moon'),
  )

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveCSS('--moon', '1')
  expect(before.trim()).toBe('0')
})

test('Explore titles and artwork share a gutter in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/explore')

  const content = page.getByRole('main')
  const title = content.getByRole('heading', { level: 1 })
  const cover = content.getByRole('article').first().locator('svg').first()

  await expect(cover).toBeInViewport({ ratio: 0.99 })

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })

    const left = await title.evaluate((element) => element.getBoundingClientRect().left)
    const start = await cover.evaluate((element) => element.getBoundingClientRect().left)

    const bounds = await cover.boundingBox()

    expect(bounds?.y).toBeGreaterThanOrEqual(0)

    expect((bounds?.y ?? 0) + (bounds?.height ?? 0)).toBeLessThanOrEqual(
      page.viewportSize()?.height ?? 0,
    )

    expect(Math.abs(start - left)).toBeLessThan(1)
  }
})
