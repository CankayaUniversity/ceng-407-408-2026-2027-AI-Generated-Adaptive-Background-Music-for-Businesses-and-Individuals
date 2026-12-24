const longestSide = 1280

export function fitPhotoSize(width: number, height: number) {
  const scale = Math.min(1, longestSide / Math.max(width, height))

  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

export function drawSmallPhoto(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  onPhoto: (photo: Blob | null) => void,
) {
  const canvas = document.createElement('canvas')
  const { width, height } = fitPhotoSize(sourceWidth, sourceHeight)

  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')?.drawImage(source, 0, 0, width, height)
  canvas.toBlob(onPhoto, 'image/jpeg', 0.85)
}

export async function shrinkPhoto(photo: Blob) {
  const picture = await createImageBitmap(photo)

  return new Promise<Blob | null>((resolve) => {
    drawSmallPhoto(picture, picture.width, picture.height, resolve)
    picture.close()
  })
}
