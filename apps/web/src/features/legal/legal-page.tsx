import { useFormatter, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import type { LegalDocument } from '@/locales/legal-texts'

import styles from './legal-page.module.css'
import { LegalSection } from './legal-section'

type LegalPageProps = {
  title: string
  document: LegalDocument
  changedOn: Date
  facts: Record<string, ReactNode>
}

export function LegalPage({ title, document, changedOn, facts }: LegalPageProps) {
  const text = useTranslations('legal')
  const format = useFormatter()

  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>

        <p className={styles.description}>{document.description}</p>

        <p>{text('changed', { date: format.dateTime(changedOn, { dateStyle: 'long' }) })}</p>
      </header>

      <nav className={styles.contents} aria-label={text('contents')}>
        {document.sections.map((section) => (
          <a key={section.id} href={`#${section.id}`}>
            {section.title}
          </a>
        ))}
      </nav>

      <div className={styles.sections}>
        {document.sections.map((section) => (
          <LegalSection key={section.id} section={section}>
            {facts[section.id]}
          </LegalSection>
        ))}
      </div>
    </article>
  )
}
