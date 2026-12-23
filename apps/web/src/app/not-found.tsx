import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'

import styles from './not-found.module.css'

export default function NotFoundPage() {
  const text = useTranslations('notFound')

  return (
    <main className={styles.page}>
      <EmptyState heading="h1" title={text('title')} description={text('description')}>
        <ButtonLink href="/" look="primary">
          {text('action')}
        </ButtonLink>
      </EmptyState>
    </main>
  )
}
