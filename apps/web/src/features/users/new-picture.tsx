import Image from 'next/image'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Dialog } from '@/components/dialog'
import { DialogActions } from '@/components/dialog-actions'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import { sendFile } from '@/lib/api/send-file'

import styles from './new-picture.module.css'

type NewPictureProps = {
  photo: Blob | undefined
  preview: string | undefined
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}

export function NewPicture({ photo, preview, isOpen, onOpenChange }: NewPictureProps) {
  const text = useTranslations('settings.picture')
  const { showMessage, showProblem } = useMessages()

  const save = api.useMutation('put', '/api/users/me/picture', {
    onError: showProblem,
    onSuccess: () => {
      showMessage(text('saved'))
      onOpenChange(false)
    },
  })

  return (
    <Dialog title={text('preview')} isOpen={isOpen} onOpenChange={onOpenChange}>
      {photo && preview && (
        <>
          <div className={styles.preview}>
            <Image src={preview} alt="" fill unoptimized />
          </div>

          <DialogActions>
            <Button
              look="primary"
              disabled={save.isPending}
              onClick={() => save.mutate(sendFile(photo))}
            >
              {text('use')}
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  )
}
