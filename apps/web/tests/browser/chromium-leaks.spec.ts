import { expect, test, type Route } from '@playwright/test'

import { forbiddenNames, forbiddenWords } from './forbidden-words'
import { visitors } from './visitors'

const readTypes = ['document', 'fetch', 'script', 'xhr']
const headersOfTheWeb = ['cache-control', 'connection', 'keep-alive']
const placesWithCompanies = /^\/(privacy|api\/site)$/
const addressOfData = /\/api\//g
const idOfAnswer = /"[\w-]{21}[mv]\\?"/g
const messageOfTheBrowser = /^Failed to load resource/

type Answer = { address: string; content: string; forbidden: RegExp[] }

function findForbidden(type: string): RegExp[] {
  if (/html|json|x-component/.test(type)) {
    return forbiddenWords
  }

  return type.includes('javascript') ? [forbiddenNames, /sourceMappingURL/] : []
}

async function passOn(route: Route): Promise<Answer> {
  const response = await route.fetch()
  const body = await response.text()

  await route.fulfill({ response, body })

  const headers = Object.entries(response.headers())
    .filter(([name]) => !headersOfTheWeb.includes(name))
    .join('\n')

  return {
    address: new URL(response.url()).pathname,
    content: `${headers}\n${body}`,
    forbidden: findForbidden(response.headers()['content-type'] ?? ''),
  }
}

function findLeaks({ address, content, forbidden }: Answer) {
  const mayNameCompanies = placesWithCompanies.test(address)
  const patterns = forbidden.filter((pattern) => !mayNameCompanies || pattern !== forbiddenNames)
  const text = content.replace(addressOfData, '/').replace(idOfAnswer, '""')

  return patterns.flatMap((pattern) =>
    [...text.matchAll(new RegExp(pattern, 'giu'))].map(
      ({ index }) => `${address}: ${text.slice(Math.max(0, index - 40), index + 40)}`,
    ),
  )
}

for (const { name, storageState, pages } of visitors.filter((visitor) => visitor.isUser)) {
  test.describe(name, () => {
    test.use({ storageState })

    test('no page, answer, header or message tells how the app works', async ({ page }) => {
      test.setTimeout(180_000)

      const messages: string[] = []
      const answers: Answer[] = []

      await page.route('**/*', async (route) => {
        if (readTypes.includes(route.request().resourceType())) {
          answers.push(await passOn(route))
        } else {
          await route.continue()
        }
      })

      page.on('console', (message) => messages.push(message.text()))

      for (const address of pages) {
        await page.goto(address, { waitUntil: 'networkidle' })
      }

      await page.unrouteAll({ behavior: 'wait' })

      const consoleOutput = {
        address: 'console',
        content: messages.filter((message) => !messageOfTheBrowser.test(message)).join('\n'),
        forbidden: forbiddenWords,
      }

      expect(answers.length).toBeGreaterThan(pages.length)
      expect([...answers, consoleOutput].flatMap(findLeaks)).toEqual([])
    })
  })
}
