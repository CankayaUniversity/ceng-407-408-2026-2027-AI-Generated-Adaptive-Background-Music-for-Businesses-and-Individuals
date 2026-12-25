import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { ContactForm } from '@/features/help/contact-form'
import { Questions } from '@/features/help/questions'
import { KeysList } from '@/features/player/keys-list'
import { helpAddress } from '@/lib/addresses'
import { createPublicPage } from '@/lib/public-page'

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations()

  return createPublicPage({
    title: text('help.title'),
    description: text('help.description'),
    address: helpAddress,
  })
}

export default async function HelpPage() {
  const text = await getTranslations()

  return (
    <>
      <PageHeader title={text('help.title')} />

      <Questions />

      <Card title={text('player.keys.title')}>
        <KeysList />
      </Card>

      <ContactForm />
    </>
  )
}
