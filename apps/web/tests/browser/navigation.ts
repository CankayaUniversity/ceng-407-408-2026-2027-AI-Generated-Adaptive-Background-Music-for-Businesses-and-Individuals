import type { Page } from '@playwright/test'

export function mainMenu(page: Page) {
  return page.getByRole('navigation', { name: 'Main menu', exact: true })
}

export function sideLibrary(page: Page) {
  return page.getByRole('region', { name: 'Library', exact: true })
}

export async function openPanel(page: Page, name: string) {
  await page
    .getByRole('banner')
    .getByRole('button', { name: new RegExp(`^${name}(,|$)`) })
    .click()

  return page.getByRole('dialog', { name, exact: true })
}
