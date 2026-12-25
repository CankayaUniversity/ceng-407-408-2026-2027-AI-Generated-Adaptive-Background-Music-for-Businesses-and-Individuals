import { useTranslations } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'

import { RecordRow } from '../parts/record-row'
import { StateLabel } from '../parts/state-label'
import { useAdminFormats } from '../use-admin-formats'

import { ReportActions } from './report-actions'
import styles from './report-record.module.css'
import { ReportTarget } from './report-target'
import { SongSound } from './song-sound'

export function ReportRecord({ report }: { report: Schema<'Report'> }) {
  const text = useTranslations()
  const { writeMoment } = useAdminFormats()
  const { kind, reason, words, reporter, song, decision, decided_at: decidedAt } = report

  return (
    <RecordRow
      title={<ReportTarget report={report} />}
      state={
        decision && (
          <StateLabel look={decision === 'hide' ? 'bad' : 'good'}>
            {text(`admin.reports.decisions.${decision}`)}
          </StateLabel>
        )
      }
      details={[
        kind === 'question' ? null : text(`admin.reports.kinds.${kind}`),
        text(`reportReasons.${reason}`),
        text('admin.reports.from', { name: `${reporter.name} @${reporter.username}` }),
        writeMoment(report.created_at),
        decidedAt && text('admin.reports.decidedOn', { moment: writeMoment(decidedAt) }),
      ]}
    >
      {words !== '' && <p className={styles.words}>{words}</p>}

      {song && <SongSound song={song} />}

      {decision === null && <ReportActions report={report} />}
    </RecordRow>
  )
}
