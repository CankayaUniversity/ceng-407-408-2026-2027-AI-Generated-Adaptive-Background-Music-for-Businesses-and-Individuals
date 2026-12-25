import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { emptyStyleHash, messageStyleHash } from '../../src/lib/message-style-hash'

function writeHash(style: string) {
  return `sha256-${createHash('sha256').update(style).digest('base64')}`
}

test('the policy permits exactly the style of the installed message package', () => {
  const code = readFileSync('node_modules/sonner/dist/index.mjs', 'utf8')
  const [, style = '""'] = /^__insertCSS\((".*")\)/m.exec(code) ?? []

  expect(messageStyleHash).toBe(writeHash(String(JSON.parse(style))))
})

test('the policy permits the style of the message package before it has a text', () => {
  expect(emptyStyleHash).toBe(writeHash(''))
})
