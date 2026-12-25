import type { APIRequestContext, BrowserContextOptions } from '@playwright/test'

export const password = 'a long enough example'

export const signedInPeople = ['ada', 'ece', 'kule', 'mert', 'yeni_mekan'] as const

type SignedInPerson = (typeof signedInPeople)[number]

export const guest: BrowserContextOptions['storageState'] = { cookies: [], origins: [] }

export function stateOf(person: SignedInPerson) {
  return `test-results/people/${person}.json`
}

export function logIn(request: APIRequestContext, username: string, typedPassword = password) {
  return request.post('/api/auth/login', {
    data: { email: `${username}@example.com`, password: typedPassword },
  })
}
