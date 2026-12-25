import { ArrowPathIcon, CameraIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { Button } from '@/components/button'

import { AutomaticMode } from './automatic-mode'
import { failCamera, stopCamera, switchCamera } from './camera-store'
import { CameraVideo } from './camera-video'
import styles from './camera.module.css'
import { drawPhoto } from './draw-photo'
import type { LiveCameraState } from './open-camera'
import { PhotoFooter } from './photo-footer'

type LiveCameraProps = {
  camera: LiveCameraState
  onPhoto: (photo: Blob) => void
}

export function LiveCamera({ camera, onPhoto }: LiveCameraProps) {
  const text = useTranslations('mood.camera')
  const { stream, interval } = camera
  const [video, setVideo] = useState<HTMLVideoElement>()
  const [hasTwoCameras, setHasTwoCameras] = useState(false)
  const isAutomatic = interval !== null

  useEffect(() => {
    navigator.mediaDevices.enumerateDevices().then((devices) => {
      setHasTwoCameras(devices.filter((device) => device.kind === 'videoinput').length > 1)
    }, reportError)
  }, [])

  const hasSide = stream.getVideoTracks().some((track) => track.getSettings().facingMode)

  function takePhoto(source: HTMLVideoElement) {
    drawPhoto(source).then(onPhoto, failCamera)
  }

  return (
    <>
      <div className={styles.screen}>
        <CameraVideo
          stream={stream}
          className={styles.video}
          label={text('picture')}
          onReady={setVideo}
        />
      </div>

      <AutomaticMode interval={interval} isReady={video !== undefined} />

      <PhotoFooter>
        <Button look="quiet" onClick={stopCamera}>
          {text('stop')}
        </Button>

        {hasSide && hasTwoCameras && (
          <Button look="quiet" disabled={isAutomatic} onClick={switchCamera}>
            <ArrowPathIcon aria-hidden="true" />

            {text('switch')}
          </Button>
        )}

        <Button
          look="primary"
          disabled={!video || isAutomatic}
          onClick={video && (() => takePhoto(video))}
        >
          <CameraIcon aria-hidden="true" />

          {text('take')}
        </Button>
      </PhotoFooter>
    </>
  )
}
