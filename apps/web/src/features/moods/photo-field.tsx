import { ArrowUpTrayIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { ProblemText } from '@/components/problem-text'
import { largestPhoto } from '@/lib/limits'
import { photoTypes, preparePhoto, type PhotoProblem } from '@/lib/prepare-photo'

import styles from './photo-field.module.css'

type PhotoFieldProps = {
  onPhoto: (photo: Blob) => void
}

export function PhotoField({ onPhoto }: PhotoFieldProps) {
  const text = useTranslations()
  const [problem, setProblem] = useState<PhotoProblem | null>(null)
  const isShown = useRef(false)

  useEffect(() => {
    isShown.current = true

    return () => {
      isShown.current = false
    }
  }, [])

  async function choosePhoto(file: File) {
    const result = await preparePhoto(file)

    if (!isShown.current) {
      return
    }

    if (result.name === 'ready') {
      onPhoto(result.photo)
    } else {
      setProblem(result.name)
    }
  }

  return (
    <div className={styles.field}>
      <label className={styles.zone}>
        <ArrowUpTrayIcon />

        <span className={styles.label}>{text('mood.photo.choose')}</span>

        <span className={styles.limits}>{text('shared.photoLimits', { size: largestPhoto })}</span>

        <input
          className={styles.input}
          type="file"
          accept={photoTypes.join(',')}
          onChange={(event) => {
            const [file] = event.target.files ?? []

            if (file) {
              void choosePhoto(file)
            }
          }}
        />
      </label>

      {problem && (
        <ProblemText>{text(`shared.photoProblems.${problem}`, { size: largestPhoto })}</ProblemText>
      )}
    </div>
  )
}
