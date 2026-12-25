import { useTranslations } from 'next-intl'

import { WaveBars } from '@/components/wave-bars'

import styles from './listening.module.css'

export function Listening() {
  const text = useTranslations('shared')

  return (
    <div className={styles.listening} role="status" aria-label={text('loading')}>
      <WaveBars className={styles.bars} barClassName={styles.bar} />
    </div>
  )
}
