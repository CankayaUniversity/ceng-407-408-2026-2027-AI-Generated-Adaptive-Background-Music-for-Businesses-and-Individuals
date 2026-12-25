import { useTranslations } from 'next-intl'

import { useAdminFormats } from '../use-admin-formats'

import styles from './day-table.module.css'
import { measures, useWriteMeasure, type MeasuredDay } from './measures'

export function DayTable({ days }: { days: MeasuredDay[] }) {
  const text = useTranslations('admin.overview')
  const { writeDay } = useAdminFormats()
  const writeMeasure = useWriteMeasure()

  return (
    <details>
      <summary className={styles.summary}>{text('showTable')}</summary>

      <div className={styles.scroll} role="group" aria-label={text('table')} tabIndex={0}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{text('day')}</th>

              {measures.map((measure) => (
                <th key={measure} scope="col">
                  {text(measure)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {days.toReversed().map((day) => (
              <tr key={day.day}>
                <th scope="row">{writeDay(day.day)}</th>

                {measures.map((measure) => (
                  <td key={measure}>{writeMeasure(measure, day[measure])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
