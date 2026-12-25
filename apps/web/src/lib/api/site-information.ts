import { cache } from 'react'

import { readData } from './read-data'
import { serverApi } from './server'

export const readSiteInformation = cache(() => readData(serverApi.GET('/api/site')))
