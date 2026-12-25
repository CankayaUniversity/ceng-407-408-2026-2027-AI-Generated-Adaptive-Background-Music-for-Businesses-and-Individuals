import { useTranslations } from 'next-intl'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { useDeviceName } from './use-device-name'

export type DevicesToSignOut = { name: 'one'; device: Schema<'Device'> } | { name: 'others' }

type SignOutDialogProps = {
  devices: DevicesToSignOut
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}

export function SignOutDialog({ devices, isOpen, onOpenChange }: SignOutDialogProps) {
  const text = useTranslations('settings.security')
  const { showMessage, showProblem } = useMessages()
  const nameDevice = useDeviceName()

  const answers = {
    onError: showProblem,
    onSuccess: () => {
      showMessage(text('signedOut'))
      onOpenChange(false)
    },
  }

  const signOutOne = api.useMutation('delete', '/api/auth/devices/{device_id}', answers)
  const signOutOthers = api.useMutation('delete', '/api/auth/devices', answers)

  function signOut() {
    if (devices.name === 'one') {
      signOutOne.mutate({ params: { path: { device_id: devices.device.id } } })
    } else {
      signOutOthers.mutate({})
    }
  }

  return (
    <ConfirmDialog
      title={
        devices.name === 'one'
          ? text('confirmOne', { device: nameDevice(devices.device) })
          : text('confirmOthers')
      }
      description={text('confirmDescription')}
      action={text(devices.name === 'one' ? 'signOut' : 'signOutOthers')}
      isWaiting={signOutOne.isPending || signOutOthers.isPending}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      onConfirm={signOut}
    />
  )
}
