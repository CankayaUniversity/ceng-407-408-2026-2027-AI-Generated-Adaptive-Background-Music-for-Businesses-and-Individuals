import { SparklesIcon } from '@heroicons/react/24/outline'
import Image from 'next/image'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import type { usePhotoPreview } from '@/lib/use-photo-preview'

import { Camera } from './camera'
import { PhotoField } from './photo-field'
import { PhotoFooter } from './photo-footer'
import styles from './photo-form.module.css'

type PhotoFormProps = {
  source: 'camera' | 'upload'
  chosen: ReturnType<typeof usePhotoPreview>
  isWaiting: boolean
  onRemove: () => void
  onSend: (photo: Blob) => void
}

export function PhotoForm({ source, chosen, isWaiting, onRemove, onSend }: PhotoFormProps) {
  const text = useTranslations('mood.photo')
  const shared = useTranslations('shared')
  const { photo, preview, showPhoto } = chosen

  function showSource() {
    if (preview) {
      return (
        <div className={styles.preview}>
          <div className={styles.photo}>
            <Image src={preview} alt={text('chosen')} fill unoptimized />
          </div>

          <PhotoFooter>
            <Button look="quiet" onClick={onRemove}>
              {text(source === 'camera' ? 'again' : 'remove')}
            </Button>
          </PhotoFooter>
        </div>
      )
    }

    return source === 'camera' ? (
      <Camera onPhoto={showPhoto} />
    ) : (
      <div className={styles.preview}>
        <PhotoField onPhoto={showPhoto} />

        <PhotoFooter />
      </div>
    )
  }

  return (
    <>
      {showSource()}

      <Button
        look="primary"
        isWide
        disabled={!photo || isWaiting}
        onClick={photo && (() => onSend(photo))}
      >
        <SparklesIcon aria-hidden="true" />

        {shared('analyzeMood')}
      </Button>
    </>
  )
}
