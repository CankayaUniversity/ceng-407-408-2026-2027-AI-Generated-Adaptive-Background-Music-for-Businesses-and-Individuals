import Link from 'next/link'
import { getLocale, getTranslations } from 'next-intl/server'

import { CookieSettings } from '@/components/cookies/cookie-settings'
import { Companies } from '@/features/legal/companies'
import { LegalPage } from '@/features/legal/legal-page'
import { Operator } from '@/features/legal/operator'
import { complaintAddress, legalLinks, type LegalTopic } from '@/lib/legal-links'
import { createPublicPage } from '@/lib/public-page'
import { legalTexts } from '@/locales/legal-texts'

const changedOn: Record<LegalTopic, Date> = {
  terms: new Date('2026-12-25'),
  privacy: new Date('2026-12-27'),
  cookies: new Date('2026-12-27'),
  copyright: new Date('2026-12-25'),
  imprint: new Date('2026-12-25'),
}

async function readDocument(topic: LegalTopic) {
  const pages = await getTranslations('pages')

  return { title: pages(topic), document: legalTexts[await getLocale()][topic] }
}

export async function legalMetadata(topic: LegalTopic) {
  const { title, document } = await readDocument(topic)
  const titles = await getTranslations('tabTitles')

  return createPublicPage({
    title: topic === 'privacy' ? titles('privacy') : title,
    description: document.description,
    address: legalLinks[topic],
  })
}

export async function LegalDocument({ topic }: { topic: LegalTopic }) {
  const content = await readDocument(topic)
  const text = await getTranslations()

  const complaint = <Link href={complaintAddress}>{text('legal.complaint')}</Link>

  const facts = {
    operator: <Operator role="name" />,
    publisher: <Operator role="site" />,
    complaint: <Operator role="site" />,
    companies: <Companies />,
    reports: complaint,
    contributions: complaint,
    cookies: <CookieSettings />,
    device: <Link href={legalLinks.cookies}>{text('pages.cookies')}</Link>,
    controller: <Link href={legalLinks.privacy}>{text('pages.privacy')}</Link>,
    permissions: <Link href={legalLinks.terms}>{text('pages.terms')}</Link>,
  }

  return (
    <main>
      <LegalPage {...content} changedOn={changedOn[topic]} facts={facts} />
    </main>
  )
}
