import { useEffect, useRef, useState } from 'react'

export function usePhotoPreview() {
  const currentAddress = useRef<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  function forgetPhoto() {
    if (currentAddress.current) {
      URL.revokeObjectURL(currentAddress.current)
    }

    currentAddress.current = null
  }

  useEffect(() => forgetPhoto, [])

  function showPhoto(photo: Blob | null) {
    forgetPhoto()

    currentAddress.current = photo && URL.createObjectURL(photo)

    setPreview(currentAddress.current)
  }

  return { preview, showPhoto }
}
