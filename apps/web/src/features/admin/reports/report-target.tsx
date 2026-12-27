import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { writePersonAddress, writePlaylistAddress, writeSongAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

export function ReportTarget({ report }: { report: Schema<'Report'> }) {
  const text = useTranslations('admin.reports')
  const { kind, song, playlist, person } = report

  if (report.decision === 'hide' && (song || playlist)) {
    return song?.title ?? playlist?.title ?? text('noTitle')
  }

  if (song) {
    return <Link href={writeSongAddress(song.id)}>{song.title ?? text('noTitle')}</Link>
  }

  if (playlist) {
    return <Link href={writePlaylistAddress(playlist.id)}>{playlist.title ?? text('noTitle')}</Link>
  }

  if (person) {
    return <Link href={writePersonAddress(person.username)}>{person.name}</Link>
  }

  return text(kind === 'question' ? 'question' : 'gone')
}
