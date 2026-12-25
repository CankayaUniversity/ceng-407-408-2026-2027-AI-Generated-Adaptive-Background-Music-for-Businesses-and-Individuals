import { useTranslations } from 'next-intl'

import styles from './notice.module.css'

export function Contact({ email }: { email: string | null }) {
  const text = useTranslations('auth')

  if (!email) {
    return null
  }

  return (
    <p className={styles.contact}>
      {text.rich('contact', { email: () => <a href={`mailto:${email}`}>{email}</a> })}
    </p>
  )
}
