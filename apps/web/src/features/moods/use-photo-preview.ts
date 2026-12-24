import { useEffect, useState } from 'react'

export function usePhotoPreview() {
  const [preview, setPreview] = useState<string>()

  useEffect(() => (preview ? () => URL.revokeObjectURL(preview) : undefined), [preview])

  return {
    preview,
    showPhoto: (photo: Blob) => setPreview(URL.createObjectURL(photo)),
    removePhoto: () => setPreview(undefined),
  }
}
