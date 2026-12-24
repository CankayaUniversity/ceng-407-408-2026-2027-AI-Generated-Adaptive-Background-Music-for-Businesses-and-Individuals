import { VideoCameraIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'

import styles from './camera.module.css'
import { LiveCamera } from './live-camera'
import { PhotoFooter } from './photo-footer'
import { useCamera } from './use-camera'

type CameraProps = {
  onPhoto: (photo: Blob) => void
}

export function Camera({ onPhoto }: CameraProps) {
  const text = useTranslations('mood.camera')
  const { state, start, stop, fail } = useCamera()

  return (
    <div className={styles.camera}>
      {state.name === 'on' ? (
        <LiveCamera stream={state.stream} onStop={stop} onPhoto={onPhoto} onError={fail} />
      ) : (
        <>
          <div className={styles.screen}>
            <p className={styles.message} role="status">
              {text(state.name)}
            </p>
          </div>

          <PhotoFooter>
            <Button disabled={state.name === 'starting'} onClick={start}>
              <VideoCameraIcon />

              {text('start')}
            </Button>
          </PhotoFooter>
        </>
      )}
    </div>
  )
}
