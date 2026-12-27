import { beforeEach, expect, test, vi } from 'vitest'

import { ApiProblem } from '../../src/lib/api/problem'
import { readData, readPageData } from '../../src/lib/api/read-data'
import {
  readMe,
  readVisitor,
  requireAccount,
  requireAdmin,
  requireMe,
  requireModerator,
} from '../../src/lib/session/me'

const { fetchFromApi, visitor } = vi.hoisted(() => {
  const fakeFetch = vi.fn<typeof fetch>()

  vi.stubGlobal('fetch', fakeFetch)

  return { fetchFromApi: fakeFetch, visitor: { headers: new Headers() } }
})

vi.mock('next/headers', () => ({ headers: () => Promise.resolve(visitor.headers) }))

vi.mock('next/navigation', () => ({
  forbidden: () => {
    throw new Error('no access')
  },
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (address: string) => {
    throw new Error(`go to ${address}`)
  },
}))

function answer(status: number, body: unknown) {
  fetchFromApi.mockResolvedValue(new Response(JSON.stringify(body), { status }))
}

beforeEach(() => {
  fetchFromApi.mockReset()

  visitor.headers = new Headers({
    cookie: 'session=secret; language=en',
    'x-forwarded-for': '203.0.113.7',
    'x-page': '/library?tab=liked',
    'user-agent': 'browser',
  })
})

test('the API gets the cookies and the address of the visitor, and nothing else', async () => {
  answer(200, { name: 'Kule Kahve', has_finished_onboarding: true })

  await expect(requireMe()).resolves.toMatchObject({ name: 'Kule Kahve' })

  const [address = ''] = fetchFromApi.mock.lastCall ?? []
  const request = new Request(address)

  expect(request.url).toBe('http://api:8000/api/users/me')

  expect(Object.fromEntries(request.headers)).toEqual({
    cookie: 'session=secret; language=en',
    'x-forwarded-for': '203.0.113.7',
  })
})

test('a visitor goes to the login and comes back to the same page', async () => {
  answer(401, { code: 'signed_out', message: 'Log in' })

  await expect(readMe()).resolves.toBeNull()

  answer(401, { code: 'signed_out', message: 'Log in' })

  await expect(requireMe()).rejects.toThrow('go to /login?next=%2Flibrary%3Ftab%3Dliked')
})

test('a new person goes to the onboarding, and the onboarding itself is open', async () => {
  answer(200, { has_finished_onboarding: false })

  await expect(requireMe()).rejects.toThrow('go to /onboarding')

  answer(200, { has_finished_onboarding: false })

  await expect(requireAccount()).resolves.toEqual({ has_finished_onboarding: false })
})

test('a blocked person goes to the login and sees the reason there', async () => {
  const message = 'Your account is closed'

  answer(403, { code: 'blocked', message })

  await expect(readVisitor()).resolves.toEqual({ name: 'blocked', message })

  answer(403, { code: 'blocked', message })

  await expect(requireMe()).rejects.toThrow('go to /login')
})

test('a broken API is not the same as a visitor', async () => {
  answer(500, { code: 'unexpected', message: 'Something went wrong' })

  await expect(requireMe()).rejects.toBeInstanceOf(ApiProblem)
})

test.each([404, 422])('an address with the answer %i has no page', async (status) => {
  const refused = Promise.reject(new ApiProblem(status, { code: 'not_found', message: '' }))

  await expect(readPageData(refused)).rejects.toThrow('not found')
})

test('a refused answer on a page opens the page for no access', async () => {
  const refused = new ApiProblem(403, { code: 'not_allowed', message: '' })
  const blocked = new ApiProblem(403, { code: 'blocked', message: '' })

  await expect(readData(Promise.reject(refused))).rejects.toBe(refused)
  await expect(readPageData(Promise.reject(refused))).rejects.toThrow('no access')
  await expect(readPageData(Promise.reject(blocked))).rejects.toThrow('go to /login')
})

test('another problem on a public page is not hidden', async () => {
  const broken = new ApiProblem(500, { code: 'unexpected', message: '' })

  await expect(readPageData(Promise.reject(broken))).rejects.toBe(broken)
  await expect(readPageData(Promise.resolve({ data: 5 }))).resolves.toBe(5)
})

test.each([
  { role: 'user', admin_door: null, page: 'not found', reports: 'not found' },
  { role: 'moderator', admin_door: 'secret', page: 'go to /secret/reports', reports: 'open' },
  { role: 'admin', admin_door: 'secret', page: 'open', reports: 'open' },
])('the admin area for the role $role', async ({ role, admin_door, page, reports }) => {
  const open = async (check: () => Promise<unknown>) => {
    answer(200, { role, admin_door, has_finished_onboarding: true })

    try {
      await check()

      return 'open'
    } catch (error) {
      return error instanceof Error ? error.message : 'unknown'
    }
  }

  expect(await open(() => requireAdmin('secret'))).toBe(page)
  expect(await open(() => requireModerator('secret'))).toBe(reports)
  expect(await open(() => requireAdmin('admin'))).toBe('not found')
  expect(await open(() => requireModerator('admin'))).toBe('not found')
})
