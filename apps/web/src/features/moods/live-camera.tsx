import { CameraIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useCallback, useState } from 'react'

import { Button } from '@/components/button'

import styles from './camera.module.css'
import { drawPhoto } from './draw-photo'
import { PhotoFooter } from './photo-footer'

type LiveCameraProps = {
  stream: MediaStream
  onStop: () => void
  onPhoto: (photo: Blob) => void
  onError: (error: unknown) => void
}

export function LiveCamera({ stream, onStop, onPhoto, onError }: LiveCameraProps) {
  const text = useTranslations('mood.camera')
  const [readyVideo, setReadyVideo] = useState<HTMLVideoElement>()

  const showStream = useCallback(
    (video: HTMLVideoElement) => {
      video.srcObject = stream

      return () => {
        video.srcObject = null
      }
    },
    [stream],
  )

  function takePhoto(video: HTMLVideoElement) {
    drawPhoto(video).then(onPhoto, onError)
  }

  return (
    <>
      <div className={styles.screen}>
        <video
          ref={showStream}
          className={styles.video}
          autoPlay
          muted
          playsInline
          onLoadedData={(event) => setReadyVideo(event.currentTarget)}
          aria-label={text('picture')}
        />
      </div>

      <PhotoFooter>
        <Button look="quiet" onClick={onStop}>
          {text('stop')}
        </Button>

        <Button
          look="primary"
          disabled={!readyVideo}
          onClick={readyVideo && (() => takePhoto(readyVideo))}
        >
          <CameraIcon />

          {text('take')}
        </Button>
      </PhotoFooter>
    </>
  )
}
