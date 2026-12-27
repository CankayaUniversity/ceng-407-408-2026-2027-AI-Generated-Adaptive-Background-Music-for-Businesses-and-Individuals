import { ImageResponse } from 'next/og'

import { sharePictureSize } from '@/components/share-picture'
import { LandingPicture } from '@/features/landing/landing-picture'
import { texts } from '@/locales/languages'

export const alt = texts.tr.app.name

export const size = sharePictureSize

export const contentType = 'image/png'

export default function SitePicture() {
  return new ImageResponse(<LandingPicture />, sharePictureSize)
}
