import createFetchClient from 'openapi-fetch'
import createQueryHooks from 'openapi-react-query'

import { writeLoginAddress } from '../addresses'

import { announceChanges } from './announce-change'
import type { paths } from './schema'
import { stopOnProblem } from './stop-on-problem'

function openLogin() {
  const { pathname, search } = window.location

  window.location.assign(writeLoginAddress(pathname + search))
}

export const browserApi = createFetchClient<paths>()

browserApi.use(stopOnProblem(openLogin), announceChanges)

export const backgroundApi = createFetchClient<paths>()

backgroundApi.use(stopOnProblem(), announceChanges)

export const api = createQueryHooks(browserApi)

export const backgroundQueries = createQueryHooks(backgroundApi)
