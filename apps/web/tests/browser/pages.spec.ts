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
  '/profile',
  '/create',
  '/mood',
  '/not-a-page',
]

declare global {
  interface Window {
    policyViolations: string[]
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.policyViolations = []

    document.addEventListener('securitypolicyviolation', (violation) => {
      window.policyViolations.push(`${violation.effectiveDirective} ${violation.blockedURI}`)
    })
  })
})

for (const address of pages) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${address} fits the screen, is accessible and keeps its policy in ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme })
      const response = await page.goto(address)

      expect(response?.headers()['content-security-policy']).toContain("'strict-dynamic'")

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      const hiddenWidth = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )

      expect(hiddenWidth).toBeLessThanOrEqual(0)

      expect(await page.evaluate(() => window.policyViolations)).toEqual([])

      const report = await new AxeBuilder({ page }).analyze()

      expect(report.violations).toEqual([])
    })
  }
}
