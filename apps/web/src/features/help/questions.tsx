import type { Route } from 'next'
import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { settingsAddress } from '@/lib/addresses'

import styles from './questions.module.css'

type Question = {
  name: 'account' | 'failed' | 'limit' | 'make' | 'photo' | 'public' | 'report' | 'venue'
  href?: Route
}

const questions: Question[] = [
  { name: 'make' },
  { name: 'photo', href: '/privacy' },
  { name: 'limit' },
  { name: 'failed' },
  { name: 'public' },
  { name: 'venue', href: '/terms' },
  { name: 'report' },
  { name: 'account', href: settingsAddress },
]

export function Questions() {
  const text = useTranslations('help')

  return (
    <Card title={text('questions')}>
      <dl className={styles.questions}>
        {questions.map(({ name, href }) => (
          <div key={name}>
            <dt>{text(`items.${name}.question`)}</dt>

            <dd>
              {text.rich(`items.${name}.answer`, {
                link: (words) => (href ? <Link href={href}>{words}</Link> : words),
              })}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
