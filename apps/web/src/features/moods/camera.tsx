import { VideoCameraIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'

import type { Automatic } from './automatic-mode'
import styles from './camera.module.css'
import { LiveCamera } from './live-camera'
import { PhotoFooter } from './photo-footer'
import { useCamera } from './use-camera'

type CameraProps = {
  onPhoto: (photo: Blob) => void
  automatic: Automatic
}

export function Camera({ onPhoto, automatic }: CameraProps) {
  const text = useTranslations('mood.camera')
  const { state, start, stop, switchSide, fail } = useCamera()

  return (
    <div className={styles.camera}>
      {state.name === 'on' ? (
        <LiveCamera
          stream={state.stream}
          onStop={stop}
          onSwitch={switchSide}
          onPhoto={onPhoto}
          onError={fail}
          automatic={automatic}
        />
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
