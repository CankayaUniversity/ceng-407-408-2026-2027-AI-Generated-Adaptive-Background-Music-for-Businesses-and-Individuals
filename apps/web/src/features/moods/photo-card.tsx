'use client'

import { CameraIcon, PencilSquareIcon, PhotoIcon, SparklesIcon } from '@heroicons/react/24/outline'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { ChoiceGroup } from '@/components/choice-group'
import { TextArea } from '@/components/text-area'

import type { Automatic } from './automatic-mode'
import { Camera } from './camera'
import styles from './photo-card.module.css'
import { PhotoField } from './photo-field'
import { PhotoFooter } from './photo-footer'
import type { usePhotoPreview } from './use-photo-preview'

const sources = ['upload', 'camera', 'words'] as const

type Source = (typeof sources)[number]

const icons: Record<Source, ReactNode> = {
  upload: <PhotoIcon />,
  camera: <CameraIcon />,
  words: <PencilSquareIcon />,
}

type PhotoCardProps = {
  chosen: ReturnType<typeof usePhotoPreview>
  isWaiting: boolean
  problem?: string
  onAnalyze: () => void
  automatic: Automatic
}

export function PhotoCard({ chosen, isWaiting, problem, onAnalyze, automatic }: PhotoCardProps) {
  const text = useTranslations('mood')
  const shared = useTranslations('shared')

  const [source, setSource] = useState<Source>('upload')
  const [words, setWords] = useState('')
  const { preview, showPhoto, removePhoto } = chosen

  const inputs: Record<Source, ReactNode> = {
    upload: (
      <>
        <PhotoField onPhoto={showPhoto} />

        <PhotoFooter />
      </>
    ),

    camera: <Camera onPhoto={showPhoto} automatic={automatic} />,

    words: (
      <TextArea
        label={text('describe')}
        example={text('describeExample')}
        longest={400}
        value={words}
        onChange={setWords}
      />
    ),
  }

  function changeSource(newSource: Source) {
    removePhoto()
    setSource(newSource)
  }

  return (
    <Card
      title={text('readRoom')}
      icon={<SparklesIcon />}
      description={text('readRoomDescription')}
    >
      <ChoiceGroup
        label={text('source')}
        look="tabs"
        choices={sources.map((value) => ({
          value,
          label: text(`sources.${value}`),
          icon: icons[value],
        }))}
        value={source}
        onChange={changeSource}
      />

      {preview ? (
        <div className={styles.preview}>
          <div className={styles.photo}>
            <Image src={preview} alt={text('photo.chosen')} fill unoptimized />
          </div>

          <PhotoFooter>
            <Button look="quiet" onClick={removePhoto}>
              {text(source === 'camera' ? 'photo.again' : 'photo.remove')}
            </Button>
          </PhotoFooter>
        </div>
      ) : (
        inputs[source]
      )}

      {problem && (
        <p className={styles.problem} role="alert">
          {problem}
        </p>
      )}

      <Button look="primary" isWide disabled={!preview || isWaiting} onClick={onAnalyze}>
        <SparklesIcon />

        {shared('analyzeMood')}
      </Button>
    </Card>
  )
}
