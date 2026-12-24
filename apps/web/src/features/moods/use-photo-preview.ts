import { useCallback, useEffect, useState } from 'react'

export function usePhotoPreview() {
  const [chosen, setChosen] = useState<{ photo: Blob; url: string }>()

  useEffect(() => (chosen ? () => URL.revokeObjectURL(chosen.url) : undefined), [chosen])

  return {
    photo: chosen?.photo,
    preview: chosen?.url,
    showPhoto: (photo: Blob) => setChosen({ photo, url: URL.createObjectURL(photo) }),
    removePhoto: useCallback(() => setChosen(undefined), []),
  }
}
