import { useRef } from 'react'

import { Button } from '@/components/button'
import { photoTypes } from '@/lib/prepare-photo'

type FileButtonProps = {
  label: string
  onFile: (file: File) => void
}

export function FileButton({ label, onFile }: FileButtonProps) {
  const field = useRef<HTMLInputElement>(null)

  return (
    <>
      <Button onClick={() => field.current?.click()}>{label}</Button>

      <input
        ref={field}
        type="file"
        accept={photoTypes.join(',')}
        aria-label={label}
        hidden
        onChange={(event) => {
          const [file] = event.target.files ?? []

          event.target.value = ''

          if (file) {
            onFile(file)
          }
        }}
      />
    </>
  )
}
