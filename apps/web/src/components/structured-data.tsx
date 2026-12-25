import { headers } from 'next/headers'

import { nonceHeader } from '@/lib/request-headers'
import { readSiteAddress } from '@/lib/site-address'
import { writeStructuredData, type Facts } from '@/lib/structured-data'

type StructuredDataProps = {
  describe: (site: URL) => Facts
}

export async function StructuredData({ describe }: StructuredDataProps) {
  const visitor = await headers()
  const site = readSiteAddress(visitor)

  return (
    site && (
      <script
        type="application/ld+json"
        nonce={visitor.get(nonceHeader) ?? undefined}
        dangerouslySetInnerHTML={{ __html: writeStructuredData(describe(site)) }}
      />
    )
  )
}
