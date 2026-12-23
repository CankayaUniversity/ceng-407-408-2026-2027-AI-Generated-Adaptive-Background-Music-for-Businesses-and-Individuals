'use client'

import {
  CameraIcon,
  PencilSquareIcon,
  PhotoIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { ChoiceGroup } from '@/components/choice-group'
import { TextArea } from '@/components/text-area'

import { Camera } from './camera'
import styles from './photo-card.module.css'
import { PhotoField } from './photo-field'
import { usePhotoPreview } from './use-photo-preview'

type Source = 'camera' | 'upload' | 'words'

export function PhotoCard() {
  const text = useTranslations('mood')

  const [source, setSource] = useState<Source>('upload')
  const [words, setWords] = useState('')
  const { preview, showPhoto } = usePhotoPreview()

  function changeSource(newSource: Source) {
    showPhoto(null)
    setSource(newSource)
  }

  return (
    <Card
      title={text('readRoom')}
      icon={<SparklesIcon aria-hidden="true" />}
      description={text('readRoomDescription')}
    >
      <ChoiceGroup
        label={text('source')}
        look="tabs"
        choices={[
          { value: 'upload', label: text('upload'), icon: <PhotoIcon aria-hidden="true" /> },
          { value: 'camera', label: text('cameraTab'), icon: <CameraIcon aria-hidden="true" /> },
          { value: 'words', label: text('words'), icon: <PencilSquareIcon aria-hidden="true" /> },
        ]}
        value={source}
        onChange={changeSource}
      />

      {preview && (
        <div className={styles.preview}>
          <div className={styles.photo}>
            <Image src={preview} alt={text('photo.chosen')} fill unoptimized />
          </div>

          <Button look="quiet" onClick={() => showPhoto(null)}>
            {text(source === 'camera' ? 'photo.again' : 'photo.remove')}
          </Button>
        </div>
      )}

      {!preview && source === 'upload' && <PhotoField onPhoto={showPhoto} />}

      {!preview && source === 'camera' && <Camera onPhoto={showPhoto} />}

      {source === 'words' && (
        <TextArea
          label={text('describe')}
          example={text('describeExample')}
          longest={400}
          value={words}
          onChange={setWords}
        />
      )}

      {source !== 'words' && (
        <p className={styles.privacy}>
          <ShieldCheckIcon aria-hidden="true" />

          {text('privacy')}
        </p>
      )}

      <Button look="wide primary" disabled>
        <SparklesIcon aria-hidden="true" />

        {text('analyze')}
      </Button>
    </Card>
  )
}
