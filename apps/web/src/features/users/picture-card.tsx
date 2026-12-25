'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Avatar } from '@/components/avatar'
import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { ProblemText } from '@/components/problem-text'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { largestPhoto } from '@/lib/limits'
import { preparePhoto, type PhotoProblem } from '@/lib/prepare-photo'
import { usePhotoPreview } from '@/lib/use-photo-preview'

import { FileButton } from './file-button'
import { NewPicture } from './new-picture'
import styles from './picture-card.module.css'

export function PictureCard({ me }: { me: Schema<'Me'> }) {
  const text = useTranslations()
  const { showMessage, showProblem } = useMessages()
  const { photo, preview, showPhoto } = usePhotoPreview()
  const [isOpen, setIsOpen] = useState(false)
  const [problem, setProblem] = useState<PhotoProblem | null>(null)

  const remove = api.useMutation('delete', '/api/users/me/picture', {
    onSuccess: () => showMessage(text('settings.picture.removed')),
    onError: showProblem,
  })

  async function choose(file: File) {
    const result = await preparePhoto(file)

    if (result.name === 'ready') {
      setProblem(null)
      showPhoto(result.photo)
      setIsOpen(true)
    } else {
      setProblem(result.name)
    }
  }

  return (
    <Card title={text('settings.picture.title')}>
      <div className={styles.picture}>
        <Avatar name={me.name} picture={me.picture} size="large" />

        <div className={styles.side}>
          <div className={styles.actions}>
            <FileButton
              label={text('settings.picture.choose')}
              onFile={(file) => void choose(file)}
            />

            {me.picture && (
              <Button look="quiet" disabled={remove.isPending} onClick={() => remove.mutate({})}>
                {text('settings.picture.remove')}
              </Button>
            )}
          </div>

          <p className={styles.limits}>{text('shared.photoLimits', { size: largestPhoto })}</p>

          {problem && (
            <ProblemText>
              {text(`shared.photoProblems.${problem}`, { size: largestPhoto })}
            </ProblemText>
          )}
        </div>
      </div>

      <NewPicture photo={photo} preview={preview} isOpen={isOpen} onOpenChange={setIsOpen} />
    </Card>
  )
}
