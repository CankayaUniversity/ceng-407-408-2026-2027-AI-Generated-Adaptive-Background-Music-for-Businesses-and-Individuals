import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { Rows } from '@/components/rows'
import { api } from '@/lib/api/browser'

import { DeviceRow } from './device-row'
import { SignOutDialog, type DevicesToSignOut } from './sign-out-dialog'
import styles from './security-card.module.css'

export function Devices() {
  const text = useTranslations('settings.security')
  const query = api.useQuery('get', '/api/auth/devices')
  const [chosen, setChosen] = useState<DevicesToSignOut>({ name: 'others' })
  const [isAsking, setIsAsking] = useState(false)

  function ask(devices: DevicesToSignOut) {
    setChosen(devices)
    setIsAsking(true)
  }

  return (
    <div>
      <h3 className={styles.name}>{text('devices')}</h3>

      <QueryContent query={query} loading={<LoadingRows count={2} />}>
        {(devices) => (
          <>
            <Rows label={text('devices')}>
              {devices.map((device) => (
                <DeviceRow
                  key={device.id}
                  device={device}
                  onSignOut={() => ask({ name: 'one', device })}
                />
              ))}
            </Rows>

            {devices.length > 1 && (
              <div className={styles.others}>
                <Button onClick={() => ask({ name: 'others' })}>{text('signOutOthers')}</Button>
              </div>
            )}
          </>
        )}
      </QueryContent>

      <SignOutDialog devices={chosen} isOpen={isAsking} onOpenChange={setIsAsking} />
    </div>
  )
}
