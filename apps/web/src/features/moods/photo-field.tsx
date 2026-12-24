import { ArrowUpTrayIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { shrinkPhoto } from '@/lib/photo'

import styles from './photo-field.module.css'

type PhotoProblem = 'tooLarge' | 'wrongType' | 'unreadable'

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
  const isShown = useRef(false)

  useEffect(() => {
    isShown.current = true

    return () => {
      isShown.current = false
    }
  }, [])

  async function preparePhoto(file: File) {
    try {
      const photo = await shrinkPhoto(file)

      if (!photo) {
        setProblem('unreadable')
      } else if (isShown.current) {
        onPhoto(photo)
      }
    } catch (error) {
      if (!(error instanceof DOMException)) {
        throw error
      }

      setProblem('unreadable')
    }
  }

  function choosePhoto(file: File | undefined) {
    if (!file) {
      return
    }

    const newProblem = findProblem(file)

    setProblem(newProblem)

    if (!newProblem) {
      void preparePhoto(file)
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
