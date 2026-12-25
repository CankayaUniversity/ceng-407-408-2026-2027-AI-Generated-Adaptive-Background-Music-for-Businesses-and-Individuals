import { expect, test } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

import { logIn, signedInPeople, stateOf } from './people'

for (const person of signedInPeople) {
  test(`${person} signs in`, async ({ request }) => {
    expect((await logIn(request, person)).status()).toBe(200)

    const { cookies } = await request.storageState()
    const plainCookies = cookies.map((cookie) => ({ ...cookie, secure: false }))

    expect(plainCookies).toHaveLength(1)

    await mkdir(dirname(stateOf(person)), { recursive: true })
    await writeFile(stateOf(person), JSON.stringify({ cookies: plainCookies, origins: [] }))
  })
}
