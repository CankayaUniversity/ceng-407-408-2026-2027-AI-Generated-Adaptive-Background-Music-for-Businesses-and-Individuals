import { useTranslations } from 'next-intl'

import styles from './keys-list.module.css'
import { playerKeys } from './player-keys'

export function KeysList() {
  const text = useTranslations('player')

  return (
    <dl className={styles.keys}>
      {playerKeys.map(({ name, withShift, label }) => (
        <div key={label}>
          <dt>{text(label)}</dt>

          <dd>
            {withShift && <kbd>Shift</kbd>}

            <kbd>{text(`keys.names.${name}`)}</kbd>
          </dd>
        </div>
      ))}
    </dl>
  )
}
