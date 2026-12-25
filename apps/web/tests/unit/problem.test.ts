import createClient from 'openapi-fetch'
import { expect, test, vi } from 'vitest'

import { describeProblem } from '../../src/lib/api/describe-problem'
import { ApiProblem, ConnectionProblem, readProblem } from '../../src/lib/api/problem'
import { shouldTryAgain } from '../../src/lib/api/query-client'
import type { paths } from '../../src/lib/api/schema'
import { stopOnProblem } from '../../src/lib/api/stop-on-problem'

const texts = { noConnection: 'No connection', unexpected: 'Something went wrong' }

function makeClient(answer: Response | Error, onSessionEnd?: () => void) {
  const client = createClient<paths>({
    baseUrl: 'http://localhost',
    fetch: () => (answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer)),
  })

  client.use(stopOnProblem(onSessionEnd))

  return client
}

function answerWith(status: number, body: unknown = { code: 'some_code', message: 'Some text' }) {
  return new Response(JSON.stringify(body), { status })
}

test('a problem keeps the code, the text and the status of the API', async () => {
  const problem = await readProblem(answerWith(429))

  expect(problem).toMatchObject({ status: 429, code: 'some_code', message: 'Some text' })
  expect(describeProblem(problem, texts)).toBe('Some text')
})

test.each(['Internal Server Error', '<html></html>', '', '{}', 'null', '{"code": 5}'])(
  'the answer "%s" gives a general text',
  async (body) => {
    const problem = await readProblem(new Response(body, { status: 502 }))

    expect(problem).toMatchObject({ status: 502, code: 'unexpected' })
    expect(describeProblem(problem, texts)).toBe('Something went wrong')
  },
)

test('an unknown error never shows its own text', () => {
  expect(describeProblem(new Error('x is not a function'), texts)).toBe('Something went wrong')
})

test('a request without a connection has its own text', async () => {
  const request = makeClient(new TypeError('Failed to fetch')).GET('/api/home')
  const problem: unknown = await request.catch((error: unknown) => error)

  expect(problem).toBeInstanceOf(ConnectionProblem)
  expect(describeProblem(problem, texts)).toBe('No connection')
})

test('a stopped request stays a stopped request', async () => {
  const stop = new DOMException('Stopped', 'AbortError')

  await expect(makeClient(stop).GET('/api/home')).rejects.toBe(stop)
})

test('a good answer gives the data', async () => {
  const { data } = await makeClient(answerWith(200, { unread: 3 })).GET('/api/notifications/count')

  expect(data).toEqual({ unread: 3 })
})

test('the session ends with a 401, but not when a person logs in', async () => {
  const onSessionEnd = vi.fn()
  const client = makeClient(answerWith(401), onSessionEnd)

  await expect(
    client.POST('/api/auth/login', { body: { email: 'a@b.c', password: 'wrong' } }),
  ).rejects.toBeInstanceOf(ApiProblem)

  expect(onSessionEnd).not.toHaveBeenCalled()

  await expect(makeClient(answerWith(401), onSessionEnd).GET('/api/home')).rejects.toBeInstanceOf(
    ApiProblem,
  )

  expect(onSessionEnd).toHaveBeenCalledOnce()
})

test('only a problem that can pass is tried again, two times', () => {
  const broken = new ApiProblem(503, { code: 'unexpected', message: '' })
  const refused = new ApiProblem(404, { code: 'not_found', message: '' })

  expect(shouldTryAgain(0, broken)).toBe(true)
  expect(shouldTryAgain(1, new ConnectionProblem())).toBe(true)
  expect(shouldTryAgain(2, broken)).toBe(false)
  expect(shouldTryAgain(0, refused)).toBe(false)
  expect(shouldTryAgain(0, new Error())).toBe(false)
})
