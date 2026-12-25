import type { Metadata, Route } from 'next'

import {
  helpAddress,
  landingAddress,
  loginAddress,
  privacyAddress,
  signUpAddress,
  termsAddress,
} from './addresses'

type PublicPage = {
  title: NonNullable<Metadata['title']>
  description: string
  address: Route
}

export const pagesForSearch: readonly Route[] = [
  landingAddress,
  helpAddress,
  termsAddress,
  privacyAddress,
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
