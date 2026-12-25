'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { useMessages } from '@/components/use-messages'
import { longestBio, longestName } from '@/lib/limits'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import styles from './settings.module.css'
import { StyleTiles } from './style-tiles'
import { useUsername } from './use-username'
import { UsernameField } from './username-field'
import { VenueTiles } from './venue-tiles'

export function EditProfile({ me }: { me: Schema<'Me'> }) {
  const text = useTranslations()
  const { showMessage, showProblem } = useMessages()
  const [name, setName] = useState(me.name)
  const [username, setUsername] = useState(me.username)
  const [bio, setBio] = useState(me.bio)
  const [venue, setVenue] = useState(me.venue_type)
  const [favouriteStyles, setFavouriteStyles] = useState(me.favourite_styles)
  const check = useUsername(username, me.username)
  const wantedName = name.trim()

  const change = api.useMutation('patch', '/api/users/me', {
    onSuccess: () => showMessage(text('settings.saved')),
    onError: showProblem,
  })

  function save() {
    change.mutate({
      body: {
        name: wantedName,
        username,
        bio: bio.trim(),
        venue_type: venue,
        favourite_styles: favouriteStyles,
      },
    })
  }

  return (
    <form
      className={styles.parts}
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
    >
      <Card title={text('settings.profile.about')}>
        <div className={styles.parts}>
          <TextField
            label={text('settings.profile.name')}
            autoComplete="name"
            maxLength={longestName}
            value={name}
            problem={wantedName === '' ? text('shared.nameMissing') : undefined}
            onChange={setName}
          />

          <UsernameField value={username} check={check} onChange={setUsername} />

          <TextArea
            label={text('settings.profile.bio')}
            isOptional
            example={text('settings.profile.bioExample')}
            longest={longestBio}
            value={bio}
            onChange={setBio}
          />
        </div>
      </Card>

      <VenueTiles venue={venue} onChange={setVenue} />

      <StyleTiles chosen={favouriteStyles} onChange={setFavouriteStyles} />

      <div className={styles.save}>
        <Button
          type="submit"
          look="primary"
          disabled={wantedName === '' || !check.canSave || change.isPending}
        >
          {text('settings.saveChanges')}
        </Button>
      </div>
    </form>
  )
}
