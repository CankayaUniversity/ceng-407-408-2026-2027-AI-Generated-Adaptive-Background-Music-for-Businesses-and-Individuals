import { expect, test } from '@playwright/test'

import { emptyStyleHash, messageStyleHash } from '../../src/lib/message-style-hash'

const securityHeaders = {
  'permissions-policy': 'camera=(self), geolocation=(), microphone=()',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
}

test('a page, a static file and an API answer have the security headers', async ({
  page,
  request,
}) => {
  await page.goto('/help')

  const staticFile = await page
    .locator('script[src^="/_next/static/"]')
    .first()
    .evaluate((script: HTMLScriptElement) => script.src)

  for (const address of ['/help', staticFile, '/api/health']) {
    const response = await request.get(address)

    expect(response.status(), address).toBe(200)
    expect(response.headers(), address).toMatchObject(securityHeaders)
  }
})

const pagePolicy = [
  "default-src 'self'",
  "script-src 'self' 'nonce-…' 'strict-dynamic'",
  `style-src 'self' 'nonce-…' '${emptyStyleHash}' '${messageStyleHash}'`,
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' blob:",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

test('a page has a strict policy, with a new nonce each time', async ({ request }) => {
  const first = (await request.get('/help')).headers()['content-security-policy']
  const second = (await request.get('/help')).headers()['content-security-policy']

  expect(first?.replace(/'nonce-[A-Za-z0-9+/=]+'/g, "'nonce-…'")).toBe(pagePolicy)
  expect(second).not.toBe(first)
})
