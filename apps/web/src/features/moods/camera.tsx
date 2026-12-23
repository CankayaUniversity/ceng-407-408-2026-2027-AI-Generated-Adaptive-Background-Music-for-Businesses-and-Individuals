import { CameraIcon, VideoCameraIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'

import styles from './camera.module.css'
import { useCamera } from './use-camera'

type CameraProps = {
  onPhoto: (photo: Blob | null) => void
}

export function Camera({ onPhoto }: CameraProps) {
  const text = useTranslations('mood.camera')
  const { video, isOn, hasPicture, problem, start, stop, showPicture, takePhoto } = useCamera()

  return (
    <div className={styles.camera}>
      <div className={styles.screen}>
        <video
          ref={video}
          className={styles.video}
          autoPlay
          muted
          playsInline
          hidden={!isOn}
          onLoadedData={showPicture}
          aria-label={text('picture')}
        />

        {!isOn && (
          <p className={styles.message} role={problem ? 'alert' : undefined}>
            {text(problem ?? 'off')}
          </p>
        )}
      </div>

      <div className={styles.actions}>
        {isOn ? (
          <>
            <Button look="quiet" onClick={stop}>
              {text('stop')}
            </Button>

            <Button look="primary" disabled={!hasPicture} onClick={() => takePhoto(onPhoto)}>
              <CameraIcon aria-hidden="true" />

              {text('take')}
            </Button>
          </>
        ) : (
          <Button onClick={start}>
            <VideoCameraIcon aria-hidden="true" />

            {text('start')}
          </Button>
        )}
      </div>
    </div>
  )
}
