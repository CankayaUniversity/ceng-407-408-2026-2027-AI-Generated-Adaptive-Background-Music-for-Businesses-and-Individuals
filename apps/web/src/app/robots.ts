import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'

import { sitemapAddress } from '@/lib/addresses'
import { readSiteAddress, writeFullAddress } from '@/lib/site-address'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const site = readSiteAddress(await headers())

  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: site ? writeFullAddress(site, sitemapAddress) : undefined,
  }
}
