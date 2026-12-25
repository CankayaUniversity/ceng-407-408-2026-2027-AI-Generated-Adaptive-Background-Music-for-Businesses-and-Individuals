import { vi } from 'vitest'

import { chooseAll, writeChoiceCookie } from '../../src/lib/cookie-record'

export function allowSaving() {
  const { name, value } = writeChoiceCookie(chooseAll(true))

  vi.stubGlobal('document', { cookie: `${name}=${value}` })
}
