import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Dialog } from '@/components/dialog'
import { LinkField } from '@/components/link-field'
import { useCopyLink } from '@/components/use-copy-link'
import type { Schema } from '@/lib/api/schema-type'

import { FormActions } from '../parts/form-actions'

type MadeInvitationProps = {
  invitation: Schema<'MadeInvitation'>
  isOpen: boolean
  onClose: () => void
}

export function MadeInvitation({ invitation, isOpen, onClose }: MadeInvitationProps) {
  const text = useTranslations('admin.invitations')
  const shared = useTranslations('shared')
  const copyLink = useCopyLink()
  const { email, link, was_mailed: wasMailed } = invitation

  return (
    <Dialog
      title={text('made')}
      description={text(wasMailed ? 'mailed' : 'notMailed', { email })}
      isOpen={isOpen}
      onOpenChange={onClose}
    >
      <LinkField url={link} />

      <FormActions>
        <Button look="primary" onClick={() => void copyLink(link, onClose)}>
          {shared('copyLink')}
        </Button>
      </FormActions>
    </Dialog>
  )
}
