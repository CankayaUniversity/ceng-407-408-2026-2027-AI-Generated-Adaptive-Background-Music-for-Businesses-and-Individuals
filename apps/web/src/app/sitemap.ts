import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'

import { pagesForSearch } from '@/lib/public-page'
import { readSiteAddress, writeFullAddress } from '@/lib/site-address'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = readSiteAddress(await headers())

  return site ? pagesForSearch.map((address) => ({ url: writeFullAddress(site, address) })) : []
}
