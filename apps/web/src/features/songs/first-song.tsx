import { useTranslations } from 'next-intl'

import { WaveBars } from '@/components/wave-bars'

import styles from './first-song.module.css'

export function FirstSong() {
  const text = useTranslations('plan')

  return (
    <p className={styles.first}>
      <WaveBars className={styles.bars} barClassName={styles.bar} />

      {text('firstReady')}
    </p>
  )
}
