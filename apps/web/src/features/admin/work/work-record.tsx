import Link from 'next/link'
import { useMessages, useTranslations } from 'next-intl'

import { writeSongAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

import { RecordRow } from '../parts/record-row'
import { StateLabel, type StateLook } from '../parts/state-label'
import { readName } from '../read-name'
import { useAdminFormats } from '../use-admin-formats'

import styles from './work-record.module.css'

const looks = new Map<string, StateLook>([
  ['running', 'waiting'],
  ['succeeded', 'good'],
  ['failed', 'bad'],
])

function SongLink({ song }: { song: Schema<'Named'> }) {
  const text = useTranslations('admin.reports')

  return <Link href={writeSongAddress(song.id)}>{song.title ?? text('noTitle')}</Link>
}

export function WorkRecord({ entry }: { entry: Schema<'WorkEntry'> }) {
  const { kinds, results, errors } = useMessages().admin.work
  const { writeExactMoney, writeMoment, writeSeconds } = useAdminFormats()
  const result = entry.result ?? 'running'

  return (
    <RecordRow
      title={
        <>
          {`${readName(kinds, entry.kind)} `}

          {entry.song && <SongLink song={entry.song} />}
        </>
      }
      state={
        <StateLabel look={looks.get(result) ?? 'warning'}>{readName(results, result)}</StateLabel>
      }
      details={[
        writeMoment(entry.started_at),
        entry.seconds === null ? null : writeSeconds(entry.seconds),
        entry.cost === null ? null : writeExactMoney(entry.cost),
        `${entry.service} ${entry.model}`,
      ]}
    >
      {entry.error !== null && <p className={styles.error}>{readName(errors, entry.error)}</p>}
    </RecordRow>
  )
}
