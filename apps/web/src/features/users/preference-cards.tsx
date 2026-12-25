'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { CookieSettings } from '@/components/cookies/cookie-settings'
import { Switch } from '@/components/switch'
import type { Schema } from '@/lib/api/schema-type'

import { CrossfadeSelect } from './crossfade-select'
import styles from './settings.module.css'
import { usePreferences } from './use-preferences'

export function PreferenceCards({ saved }: { saved: Schema<'Preferences'> }) {
  const text = useTranslations()
  const { preferences, changePreferences } = usePreferences(saved)

  return (
    <>
      <Card title={text('settings.playback.title')}>
        <div className={styles.parts}>
          <CrossfadeSelect
            seconds={preferences.crossfade_seconds}
            onChange={(seconds) => changePreferences({ crossfade_seconds: seconds })}
          />

          <Switch
            label={text('settings.playback.similar')}
            description={text('settings.playback.similarDescription')}
            isOn={preferences.plays_similar_songs}
            onChange={(isOn) => changePreferences({ plays_similar_songs: isOn })}
          />
        </div>
      </Card>

      <Card title={text('settings.privacy.title')}>
        <div className={styles.parts}>
          <Switch
            label={text('settings.privacy.photos')}
            description={text('settings.privacy.photosDescription')}
            isOn={preferences.allows_photos}
            onChange={(isOn) => changePreferences({ allows_photos: isOn })}
          />

          <Switch
            label={text('settings.privacy.history')}
            description={text('settings.privacy.historyDescription')}
            isOn={preferences.keeps_history}
            onChange={(isOn) => changePreferences({ keeps_history: isOn })}
          />

          <Switch
            label={text('settings.privacy.followers')}
            description={text('settings.privacy.followersDescription')}
            isOn={preferences.tells_about_followers}
            onChange={(isOn) => changePreferences({ tells_about_followers: isOn })}
          />

          <div className={styles.actions}>
            <CookieSettings />

            <Link className={styles.link} href="/privacy">
              {text('pages.privacy')}
            </Link>
          </div>
        </div>
      </Card>
    </>
  )
}
