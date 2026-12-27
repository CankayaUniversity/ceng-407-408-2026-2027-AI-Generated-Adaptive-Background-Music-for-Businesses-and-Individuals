'use client'

import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { LoadingPage } from '@/components/loading-page'
import { LoadingRows } from '@/components/loading-rows'
import { PageHero } from '@/components/media/page-hero'
import { PlaylistCover } from '@/components/playlist-cover'
import { useOpenedMedia } from '@/lib/opened-media'

export default function Loading() {
  const text = useTranslations('kinds')
  const pathname = usePathname()
  const media = useOpenedMedia()

  if (media?.address !== pathname) {
    return <LoadingPage />
  }

  return (
    <>
      <PageHero
        kind={text('playlist')}
        title={media.title}
        washOf={media.covers[0]}
        picture={<PlaylistCover songs={media.covers} />}
      />

      <LoadingRows />
    </>
  )
}
