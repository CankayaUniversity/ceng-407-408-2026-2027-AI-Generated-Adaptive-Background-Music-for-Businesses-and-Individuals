import { useTranslations } from 'next-intl'

import { usePlayer } from '@/lib/player/player'

import styles from './player-message.module.css'

export function PlayerMessage() {
  const text = useTranslations('player')
  const status = usePlayer((player) => player.status)

  return (
    <p className={styles.message} role="status">
      {(status === 'blocked' || status === 'failed') && text(status)}
    </p>
  )
}
