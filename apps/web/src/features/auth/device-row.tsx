import { useFormatter, useNow, useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import type { Schema } from '@/lib/api/schema-type'

import styles from './security-card.module.css'
import { useDeviceName } from './use-device-name'

type DeviceRowProps = {
  device: Schema<'Device'>
  onSignOut: () => void
}

export function DeviceRow({ device, onSignOut }: DeviceRowProps) {
  const text = useTranslations('settings.security')
  const format = useFormatter()
  const now = useNow()
  const nameDevice = useDeviceName()

  return (
    <li className={styles.row}>
      <div>
        <p className={styles.name}>{nameDevice(device)}</p>

        <p className={styles.time}>
          {device.is_this_one
            ? text('thisDevice')
            : text('lastUsed', {
                time: format.relativeTime(new Date(device.last_used_at), now),
              })}
        </p>
      </div>

      {!device.is_this_one && <Button onClick={onSignOut}>{text('signOut')}</Button>}
    </li>
  )
}
