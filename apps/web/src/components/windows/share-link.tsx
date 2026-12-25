import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { DialogActions } from '@/components/dialog-actions'
import { LinkField } from '@/components/link-field'
import { useCopyLink } from '@/components/use-copy-link'
import { useMessages } from '@/components/use-messages'
import { canShare, shareLink } from '@/lib/share'

import { readName, writeAddressOf, type Thing } from './thing'
import { closeWindow } from './window-store'

export function ShareLink({ thing }: { thing: Thing }) {
  const text = useTranslations()
  const { showMessage } = useMessages()
  const copyLink = useCopyLink()
  const url = window.location.origin + writeAddressOf(thing)

  const send = async () => {
    const result = await shareLink({ title: readName(thing), url })

    if (result === 'blocked') {
      showMessage(text('shared.linkNotCopied'))
    }
  }

  return (
    <>
      <LinkField url={url} />

      <DialogActions leave="done">
        {canShare() && <Button onClick={() => void send()}>{text('windows.share.send')}</Button>}

        <Button look="primary" onClick={() => void copyLink(url, closeWindow)}>
          {text('shared.copyLink')}
        </Button>
      </DialogActions>
    </>
  )
}
