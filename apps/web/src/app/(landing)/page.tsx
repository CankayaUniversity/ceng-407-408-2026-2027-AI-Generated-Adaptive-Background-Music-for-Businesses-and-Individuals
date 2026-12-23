import { useTranslations } from 'next-intl'

import styles from './page.module.css'

export default function LandingPage() {
  const text = useTranslations('app')

  return (
    <main className={styles.page}>
      <h1>{text('name')}</h1>

      <p className={styles.description}>{text('description')}</p>
    </main>
  )
}
