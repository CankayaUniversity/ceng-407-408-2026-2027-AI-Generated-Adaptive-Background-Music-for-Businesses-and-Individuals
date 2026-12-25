import { expect, type Page } from '@playwright/test'

import { test } from './listener'

test.use({ viewport: { width: 1440, height: 900 } })

function findRows(page: Page) {
  return page.getByRole('complementary', { name: 'Queue' }).getByRole('listitem')
}

test.beforeEach(async ({ page }) => {
  await page
    .getByRole('region', { name: 'Player' })
    .getByRole('button', { name: 'Queue', exact: true })
    .click()

  await expect(findRows(page)).toHaveCount(4)
})

test('a drag changes the order of the queue', async ({ page }) => {
  const problems: string[] = []

  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) {
      problems.push(message.text())
    }
  })

  const handle = findRows(page).nth(0).getByRole('button').first()
  const goal = findRows(page).nth(2)

  await handle.hover()
  await page.mouse.down()
  await goal.hover({ force: true, position: { x: 10, y: 20 } })
  await goal.hover({ force: true, position: { x: 10, y: 40 } })
  await page.mouse.up()

  await expect(findRows(page)).toContainText([
    'Late evening',
    'Rainy window',
    'Lunch hour',
    'Closing time',
  ])

  expect(problems).toEqual([])
})

test('the keyboard changes the order of the queue', async ({ page }) => {
  await findRows(page).nth(0).getByRole('button').first().focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByText('Lunch hour is now number 2.')).toBeAttached()
  await page.keyboard.press('Enter')

  await expect(findRows(page)).toContainText([
    'Late evening',
    'Lunch hour',
    'Rainy window',
    'Closing time',
  ])
})

test('a song leaves the queue and the rest can be cleared', async ({ page }) => {
  await findRows(page)
    .nth(1)
    .getByRole('button', { name: /Late evening/ })
    .nth(1)
    .click()

  await expect(findRows(page)).toContainText(['Lunch hour', 'Rainy window', 'Closing time'])

  await page.getByRole('button', { name: 'Clear queue' }).click()
  await expect(findRows(page)).toHaveCount(0)
})

test('the focus goes to the next song when the keyboard removes one', async ({ page }) => {
  const remove = findRows(page).getByRole('button', { name: /^Remove from queue/ })

  await remove.nth(0).focus()
  await page.keyboard.press('Enter')

  await expect(findRows(page)).toHaveCount(3)
  await expect(remove.nth(0)).toBeFocused()
})
