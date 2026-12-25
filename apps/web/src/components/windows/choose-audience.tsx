import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/button'
import { ChoiceGroup } from '@/components/choice-group'
import { DialogActions } from '@/components/dialog-actions'
import type { Schema } from '@/lib/api/schema-type'
import { useProblemText } from '@/lib/api/use-problem-text'
import { useVisibilityChoices } from '@/lib/choices'

import { readVisibility, type SongOrPlaylist } from './thing'
import { useChangeAudience } from './use-change-audience'
import { WindowForm } from './window-form'

type Visibility = Schema<'Visibility'>

type ChooseAudienceProps = {
  thing: SongOrPlaylist
  audiences: readonly Visibility[]
  action: string
  onChanged: () => void
  children?: ReactNode
}

export function ChooseAudience({
  thing,
  audiences,
  action,
  onChanged,
  children,
}: ChooseAudienceProps) {
  const text = useTranslations()
  const describe = useProblemText()
  const choices = useVisibilityChoices()
  const current = readVisibility(thing)

  const [audience, setAudience] = useState<Visibility>(
    audiences.includes(current) ? current : 'unlisted',
  )

  const { changeAudience, forgetSongsProblem, isWaiting, songsProblem } = useChangeAudience(
    thing,
    onChanged,
  )

  const chooseAudience = (chosen: Visibility) => {
    setAudience(chosen)
    forgetSongsProblem()
  }

  return (
    <WindowForm onSend={() => changeAudience(audience)}>
      {children}

      <div>
        <ChoiceGroup
          label={text('windows.share.audience')}
          look="segments"
          choices={choices.filter(({ value }) => audiences.includes(value))}
          value={audience}
          onChange={chooseAudience}
        />
      </div>

      <p>{text(`windows.share.about.${audience}`)}</p>

      <div role="status">{songsProblem && <p>{describe(songsProblem)}</p>}</div>

      <DialogActions>
        <Button type="submit" look="primary" disabled={isWaiting}>
          {songsProblem ? text('windows.share.withSongs') : action}
        </Button>
      </DialogActions>
    </WindowForm>
  )
}
