import { fitPhotoSize } from '@/lib/photo'

export async function drawPhoto(video: HTMLVideoElement) {
  const { width, height } = fitPhotoSize(video.videoWidth, video.videoHeight)
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('The browser cannot draw a photo')
  }

  context.drawImage(video, 0, 0, width, height)

  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
}
