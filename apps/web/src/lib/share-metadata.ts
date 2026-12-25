import type { Metadata, Route } from 'next'
import { getTranslations } from 'next-intl/server'

import type { Schema } from './api/schema-type'

type SharedPage = {
  name: string
  person: string
  descriptions: string[]
  address: Route
  visibility: Schema<'Visibility'>
  type: 'music.playlist' | 'music.song' | 'profile'
}

const longestDescription = 200

export async function createShareMetadata(page: SharedPage): Promise<Metadata> {
  const text = await getTranslations('app')
  const { name, person, type } = page
  const words = page.descriptions.filter(Boolean).join(' · ')

  const description =
    words.length > longestDescription ? `${words.slice(0, longestDescription).trimEnd()}…` : words

  return {
    title: `${name} · ${person}`,
    description,
    alternates: { canonical: page.address },
    robots: { index: page.visibility === 'public' },
    openGraph: { title: name, description, type, siteName: text('name') },
  }
}
