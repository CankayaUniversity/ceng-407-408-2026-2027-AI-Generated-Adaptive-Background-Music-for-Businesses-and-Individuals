import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const pages = [
  '/',
  '/home',
  '/search',
  '/explore',
  '/library',
  '/history',
  '/notifications',
  '/create',
  '/mood',
  '/not-a-page',
]

for (const address of pages) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${address} fits the screen and is accessible in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.goto(address)

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      const hiddenWidth = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )

      expect(hiddenWidth).toBeLessThanOrEqual(0)

      const report = await new AxeBuilder({ page }).analyze()

      expect(report.violations).toEqual([])
    })
  }
}
