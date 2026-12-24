import { ArrowUpTrayIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import styles from './photo-field.module.css'

type PhotoProblem = 'tooLarge' | 'wrongType'

type PhotoFieldProps = {
  onPhoto: (photo: Blob) => void
}

const photoTypes = ['image/jpeg', 'image/png', 'image/webp']
const largestSize = 10

function findProblem(file: File): PhotoProblem | null {
  if (!photoTypes.includes(file.type)) {
    return 'wrongType'
  }

  return file.size > largestSize * 1024 * 1024 ? 'tooLarge' : null
}

export function PhotoField({ onPhoto }: PhotoFieldProps) {
  const text = useTranslations('mood.photo')
  const [problem, setProblem] = useState<PhotoProblem | null>(null)

  function choosePhoto(file: File | undefined) {
    if (!file) {
      return
    }

    const newProblem = findProblem(file)

    setProblem(newProblem)

    if (!newProblem) {
      onPhoto(file)
    }
  }

  return (
    <div>
      <label className={styles.zone}>
        <ArrowUpTrayIcon />

        <span className={styles.label}>{text('choose')}</span>

        <span className={styles.limits}>{text('limits', { size: largestSize })}</span>

        <input
          className={styles.input}
          type="file"
          accept={photoTypes.join(',')}
          onChange={(event) => choosePhoto(event.target.files?.[0])}
        />
      </label>

      {problem && (
        <p className={styles.problem} role="alert">
          {text(problem, { size: largestSize })}
        </p>
      )}
    </div>
  )
}
