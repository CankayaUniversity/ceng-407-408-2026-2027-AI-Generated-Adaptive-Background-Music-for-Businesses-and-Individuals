'use client'

import { useTranslations } from 'next-intl'

import { Dialog } from '@/components/dialog'

import { AddToPlaylist } from './add-to-playlist'
import { ChangeAudience } from './change-audience'
import { DeleteSong } from './delete-song'
import { RenameSong } from './rename-song'
import { Report } from './report'
import { Share } from './share'
import { readName } from './thing'
import { closeWindow, useWindow, type Window } from './window-store'

type DialogWindow = Exclude<Window, { name: 'delete' }>

function WindowContent({ window }: { window: DialogWindow }) {
  switch (window.name) {
    case 'playlist':
      return <AddToPlaylist songs={window.songs} />
    case 'share':
      return <Share thing={window.thing} />
    case 'audience':
      return <ChangeAudience thing={window.thing} />
    case 'report':
      return <Report thing={window.thing} />
    case 'rename':
      return <RenameSong song={window.song} />
  }
}

function useWindowTexts(window: DialogWindow | null): { title: string; description?: string } {
  const text = useTranslations()

  switch (window?.name) {
    case 'playlist':
      return { title: text('songMenu.addToPlaylist') }
    case 'share':
      return { title: text('windows.share.title', { name: readName(window.thing) }) }
    case 'audience':
      return { title: readName(window.thing) }
    case 'report':
      return {
        title: text('windows.report.title', { name: readName(window.thing) }),
        description: text('windows.report.description'),
      }
    case 'rename':
      return { title: text('windows.rename.title') }
    case undefined:
      return { title: '' }
  }
}

export function Windows() {
  const { window, number, isOpen } = useWindow()
  const deletion = window?.name === 'delete' ? window : null
  const content = window?.name === 'delete' ? null : window

  return (
    <>
      <Dialog
        {...useWindowTexts(content)}
        isOpen={isOpen && content !== null}
        onOpenChange={closeWindow}
      >
        {content && <WindowContent key={number} window={content} />}
      </Dialog>

      <DeleteSong
        song={deletion?.song}
        isOpen={isOpen && deletion !== null}
        onDeleted={deletion?.onDeleted}
      />
    </>
  )
}
