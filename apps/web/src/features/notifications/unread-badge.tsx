import NumberFlow from '@number-flow/react'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslations } from 'next-intl'

import { useNonce } from '@/components/nonce'
import { fade } from '@/lib/motion'

import styles from './unread-badge.module.css'

const mostShown = 99

export function UnreadBadge({ count }: { count: number }) {
  const text = useTranslations('notifications')
  const nonce = useNonce()

  return (
    <AnimatePresence initial={false}>
      {count > 0 && (
        <motion.b
          className={styles.badge}
          role="img"
          aria-label={text('unread', { count })}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
        >
          <NumberFlow
            value={Math.min(count, mostShown)}
            suffix={count > mostShown ? '+' : undefined}
            nonce={nonce}
          />
        </motion.b>
      )}
    </AnimatePresence>
  )
}
