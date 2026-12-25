import { ImageResponse } from 'next/og'
import type { ReactNode } from 'react'

type SharePictureProps = {
  title: string
  details: string
  picture: ReactNode
}

export const sharePictureSize = { width: 1200, height: 630 }

function SharePicture({ title, details, picture }: SharePictureProps) {
  return (
    <div
      style={{
        display: 'flex',
        gap: 64,
        alignItems: 'center',
        width: '100%',
        height: '100%',
        padding: 80,
        background: 'linear-gradient(#dbecff, #ffffff)',
        color: '#0a1440',
      }}
    >
      {picture}

      <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'block', fontSize: 72, lineClamp: 3, wordBreak: 'break-word' }}>
          {title}
        </div>

        <div style={{ display: 'block', color: '#43506b', fontSize: 34, lineClamp: 2 }}>
          {details}
        </div>
      </div>
    </div>
  )
}

export function createSharePicture(picture: SharePictureProps): ImageResponse {
  return new ImageResponse(<SharePicture {...picture} />, sharePictureSize)
}
