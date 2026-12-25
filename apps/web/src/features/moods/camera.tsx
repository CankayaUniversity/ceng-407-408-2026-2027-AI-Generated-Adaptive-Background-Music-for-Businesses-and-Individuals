import { VideoCameraIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useEffect } from 'react'

import { Button } from '@/components/button'

import { showCamera, startCamera, useCamera } from './camera-store'
import styles from './camera.module.css'
import { LiveCamera } from './live-camera'
import { PhotoFooter } from './photo-footer'

type CameraProps = {
  onPhoto: (photo: Blob) => void
}

export function Camera({ onPhoto }: CameraProps) {
  const text = useTranslations('mood.camera')
  const camera = useCamera()

  useEffect(showCamera, [])

  return (
    <div className={styles.camera}>
      {camera.name === 'on' ? (
        <LiveCamera camera={camera} onPhoto={onPhoto} />
      ) : (
        <>
          <div className={styles.screen}>
            <p className={styles.message} role="status">
              {text(camera.name)}
            </p>
          </div>

          <PhotoFooter>
            <Button disabled={camera.name === 'starting'} onClick={startCamera}>
              <VideoCameraIcon aria-hidden="true" />

              {text('start')}
            </Button>
          </PhotoFooter>
        </>
      )}
    </div>
  )
}
