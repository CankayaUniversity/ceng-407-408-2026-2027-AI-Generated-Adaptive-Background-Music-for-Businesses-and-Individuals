import { getTranslations } from 'next-intl/server'

import { drawLogoBars } from '@/components/draw-logo-bars'
import { createSharePicture, sharePictureSize } from '@/components/share-picture'

export const size = sharePictureSize

export const contentType = 'image/png'

const tile = {
  display: 'flex',
  flexShrink: 0,
  alignItems: 'center',
  justifyContent: 'center',
  width: 430,
  height: 430,
  borderRadius: 60,
  background: 'radial-gradient(circle at 50% 35%, #00205f, #06307f 55%, #1565d8)',
} as const

export default async function LandingPicture() {
  const text = await getTranslations()

  return createSharePicture({
    title: text.markup('landing.title', { accent: (words) => words }),
    details: text('app.name'),
    picture: (
      <div style={tile}>
        <svg width="320" height="320" viewBox="207 167 360 360">
          {drawLogoBars('')}
        </svg>
      </div>
    ),
  })
}
