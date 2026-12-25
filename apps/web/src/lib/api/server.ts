import { headers } from 'next/headers'
import createFetchClient from 'openapi-fetch'

import type { paths } from './schema'
import { stopOnProblem } from './stop-on-problem'

const headersOfVisitor = ['cookie', 'x-forwarded-for']

export const serverApi = createFetchClient<paths>({ baseUrl: 'http://api:8000', cache: 'no-store' })

serverApi.use(stopOnProblem(), {
  onRequest: async ({ request }) => {
    const visitor = await headers()

    for (const name of headersOfVisitor) {
      const value = visitor.get(name)

      if (value !== null) {
        request.headers.set(name, value)
      }
    }
  },
})
