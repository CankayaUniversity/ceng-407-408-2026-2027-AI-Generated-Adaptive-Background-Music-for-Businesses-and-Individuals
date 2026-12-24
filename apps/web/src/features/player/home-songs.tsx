'use client'

import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { TwoColumns } from '@/components/two-columns'

import { HomeSongList } from './home-song-list'
import { usePlayer } from './player-provider'
import { songNames } from './songs'

export function HomeSongs() {
  const text = useTranslations()
  const { played } = usePlayer().playlist

  return (
    <>
      <TwoColumns>
        <Card title={text('home.forYou')} description={text('player.samplesNote')}>
          <HomeSongList songs={songNames} />
        </Card>

        <Card title={text('home.following')}>
          <p>{text('home.followingEmpty')}</p>
        </Card>
      </TwoColumns>

      <TwoColumns>
        <Card title={text('home.recent')}>
          {played.length === 0 && <p>{text('home.recentEmpty')}</p>}

          <HomeSongList songs={played} />
        </Card>

        <Card title={text('home.mine')}>
          <p>{text('profile.noSongsDescription')}</p>
        </Card>
      </TwoColumns>
    </>
  )
}
