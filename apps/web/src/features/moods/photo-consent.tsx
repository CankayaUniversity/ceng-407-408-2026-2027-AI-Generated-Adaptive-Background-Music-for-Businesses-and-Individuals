import { ShieldCheckIcon } from '@heroicons/react/24/outline'
import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { api } from '@/lib/api/browser'

import styles from './photo-consent.module.css'

type PhotoConsentProps = {
  isWaiting: boolean
  onAgree: () => void
  onWords: () => void
}

export function PhotoConsent({ isWaiting, onAgree, onWords }: PhotoConsentProps) {
  const text = useTranslations('mood.consent')
  const pageText = useTranslations('pages')
  const site = api.useQuery('get', '/api/site')

  const describe = <Button onClick={onWords}>{text('words')}</Button>

  return (
    <QueryContent query={site} loading={<LoadingRows count={3} />}>
      {({ companies }) => {
        const names = companies.filter(({ purpose }) => purpose === 'photo').map(({ name }) => name)

        return names.length === 0 ? (
          <div className={styles.consent}>
            <p>{text('missing')}</p>

            <div className={styles.buttons}>{describe}</div>
          </div>
        ) : (
          <div className={styles.consent}>
            <h3 className={styles.title}>
              <ShieldCheckIcon aria-hidden="true" />

              {text('title')}
            </h3>

            <ul className={styles.points}>
              <li>{text('company', { company: names.join(', ') })}</li>

              <li>{text('saved')}</li>

              <li>{text('people')}</li>

              <li>{text('back')}</li>
            </ul>

            <Link className={styles.link} href="/privacy">
              {pageText('privacy')}
            </Link>

            <div className={styles.buttons}>
              <Button look="primary" disabled={isWaiting} onClick={onAgree}>
                {text('agree')}
              </Button>

              {describe}
            </div>
          </div>
        )
      }}
    </QueryContent>
  )
}
