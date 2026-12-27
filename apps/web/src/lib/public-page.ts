import type { Metadata, Route } from 'next'

import { helpAddress, landingAddress, loginAddress, signUpAddress } from './addresses'
import { legalLinks } from './legal-links'

type PublicPage = {
  title: NonNullable<Metadata['title']>
  description: string
  address: Route
}

export const pagesForSearch: readonly Route[] = [
  landingAddress,
  helpAddress,
  ...Object.values(legalLinks),
  signUpAddress,
  loginAddress,
]

export function createPublicPage({ title, description, address }: PublicPage): Metadata {
  return {
    title,
    description,
    alternates: { canonical: address },
    robots: { index: pagesForSearch.includes(address) },
  }
}
