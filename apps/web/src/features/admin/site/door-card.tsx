import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { LinkField } from '@/components/link-field'
import { useCopyLink } from '@/components/use-copy-link'
import { useMessages } from '@/components/use-messages'
import { writeAdminAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'

import { useAdminAddress } from '../navigation/use-admin-address'
import { FormActions } from '../parts/form-actions'

export function DoorCard({ webAddress }: { webAddress: string }) {
  const text = useTranslations('admin.door')
  const router = useRouter()
  const copyLink = useCopyLink()
  const { showMessage, showProblem } = useMessages()
  const [isAsking, setIsAsking] = useState(false)
  const url = `${webAddress}${useAdminAddress()('')}`

  const change = api.useMutation('post', '/api/admin/door', {
    onSuccess: ({ word }) => {
      setIsAsking(false)
      showMessage(text('changed'))
      router.replace(writeAdminAddress(word, '/site'))
      router.refresh()
    },
    onError: showProblem,
  })

  return (
    <Card title={text('title')} description={text('description')}>
      <LinkField url={url} />

      <FormActions>
        <Button onClick={() => setIsAsking(true)}>{text('change')}</Button>

        <Button look="primary" onClick={() => void copyLink(url, () => undefined)}>
          {text('copy')}
        </Button>
      </FormActions>

      <ConfirmDialog
        title={text('changeTitle')}
        description={text('changeDescription')}
        action={text('change')}
        isWaiting={change.isPending}
        isOpen={isAsking}
        onOpenChange={setIsAsking}
        onConfirm={() => change.mutate({})}
      />
    </Card>
  )
}
