const longestSide = 1280

export function fitPhotoSize(width: number, height: number) {
  const scale = Math.min(1, longestSide / Math.max(width, height))

  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

export function drawSmallPhoto(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
): Promise<Blob> {
  const { width, height } = fitPhotoSize(sourceWidth, sourceHeight)
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('The browser cannot draw a photo')
  }

  context.fillStyle = 'white'
  context.fillRect(0, 0, width, height)
  context.drawImage(source, 0, 0, width, height)

  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
}

export async function shrinkPhoto(photo: Blob): Promise<Blob> {
  const picture = await createImageBitmap(photo)

  try {
    return await drawSmallPhoto(picture, picture.width, picture.height)
  } finally {
    picture.close()
  }
}
