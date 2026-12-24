export async function drawPhoto(video: HTMLVideoElement) {
  const canvas = new OffscreenCanvas(video.videoWidth, video.videoHeight)
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('The browser cannot draw a photo')
  }

  context.drawImage(video, 0, 0)

  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
}
