import { useTranslations } from 'next-intl'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'

import { useAdminFormats } from '../use-admin-formats'

import styles from './day-chart.module.css'
import { useWriteMeasure, type Measure, type MeasuredDay } from './measures'

const thickestBar = 24
const barCorners: [number, number, number, number] = [4, 4, 0, 0]
const tick = { fill: 'var(--color-text-soft)', fontSize: 12 }

type DayChartProps = {
  days: MeasuredDay[]
  measure: Measure
}

export function DayChart({ days, measure }: DayChartProps) {
  const text = useTranslations('admin.overview')
  const { writeDay, writeShortDay } = useAdminFormats()
  const writeMeasure = useWriteMeasure()

  const highest = days.reduce((best, day) => (day[measure] > best[measure] ? day : best))

  const summary = text('chart', {
    name: text(measure),
    day: writeDay(highest.day),
    value: writeMeasure(measure, highest[measure]),
  })

  return (
    <BarChart
      className={styles.chart}
      responsive
      data={days}
      margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
      title={summary}
      aria-label={summary}
      barCategoryGap="20%"
    >
      <CartesianGrid vertical={false} stroke="var(--color-line-strong)" strokeOpacity={0.5} />

      <XAxis
        dataKey="day"
        tick={tick}
        tickFormatter={writeShortDay}
        tickLine={false}
        axisLine={{ stroke: 'var(--color-line-strong)' }}
        minTickGap={24}
      />

      <YAxis
        width="auto"
        tick={tick}
        tickFormatter={(value: number) => writeMeasure(measure, value)}
        tickLine={false}
        axisLine={false}
        allowDecimals={measure === 'cost'}
      />

      <Tooltip
        cursor={{ fill: 'var(--color-fill)' }}
        isAnimationActive={false}
        content={({ active, label }) => {
          const day = days.find((other) => other.day === label)

          return (
            active &&
            day && (
              <div className={styles.tip}>
                <strong>{writeMeasure(measure, day[measure])}</strong>

                <span>{writeDay(day.day)}</span>
              </div>
            )
          )
        }}
      />

      <Bar
        dataKey={measure}
        fill="var(--color-accent)"
        radius={barCorners}
        maxBarSize={thickestBar}
        isAnimationActive={false}
      />
    </BarChart>
  )
}
