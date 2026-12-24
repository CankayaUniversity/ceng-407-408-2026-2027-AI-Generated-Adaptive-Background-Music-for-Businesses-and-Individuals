import { ArrowPathIcon, CameraIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useState } from 'react'

import { Button } from '@/components/button'

import styles from './camera.module.css'
import { drawPhoto } from './draw-photo'
import { PhotoFooter } from './photo-footer'

type LiveCameraProps = {
  stream: MediaStream
  onStop: () => void
  onSwitch: () => void
  onPhoto: (photo: Blob) => void
  onError: (error: unknown) => void
}

export function LiveCamera({ stream, onStop, onSwitch, onPhoto, onError }: LiveCameraProps) {
  const text = useTranslations('mood.camera')
  const [readyVideo, setReadyVideo] = useState<HTMLVideoElement>()

  const [hasTwoCameras, setHasTwoCameras] = useState(false)

  useEffect(() => {
    navigator.mediaDevices.enumerateDevices().then((devices) => {
      setHasTwoCameras(devices.filter((device) => device.kind === 'videoinput').length > 1)
    }, reportError)
  }, [])

  const hasSide = stream.getVideoTracks().some((track) => track.getSettings().facingMode)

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

        {hasSide && hasTwoCameras && (
          <Button look="quiet" onClick={onSwitch}>
            <ArrowPathIcon />

            {text('switch')}
          </Button>
        )}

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
