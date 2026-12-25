import { useCallback } from 'react'

type CameraVideoProps = {
  stream: MediaStream
  className: string | undefined
  label?: string
  onReady: (video: HTMLVideoElement) => void
}

export function CameraVideo({ stream, className, label, onReady }: CameraVideoProps) {
  const showStream = useCallback(
    (video: HTMLVideoElement) => {
      video.srcObject = stream

      return () => {
        video.srcObject = null
      }
    },
    [stream],
  )

  return (
    <video
      ref={showStream}
      className={className}
      autoPlay
      muted
      playsInline
      onLoadedData={(event) => onReady(event.currentTarget)}
      aria-label={label}
      aria-hidden={label === undefined}
    />
  )
}
