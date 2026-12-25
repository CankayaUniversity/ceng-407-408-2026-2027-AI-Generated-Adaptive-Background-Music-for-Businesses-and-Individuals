import type { Page } from '@playwright/test'

export function findHiddenWidth(page: Page) {
  return page.evaluate(() => {
    const areas = [document.documentElement, ...document.querySelectorAll('main')]

    return Math.max(...areas.map((area) => area.scrollWidth - area.clientWidth))
  })
}
