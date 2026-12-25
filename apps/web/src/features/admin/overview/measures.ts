import type { Schema } from '@/lib/api/schema-type'

import { useAdminFormats } from '../use-admin-formats'

export const measures = ['songs', 'plays', 'problems', 'cost'] as const

export type Measure = (typeof measures)[number]

export type MeasuredDay = { day: string } & Record<Measure, number>

export function readDays(days: Schema<'DashboardDay'>[]): MeasuredDay[] {
  return days.map((day) => ({ ...day, cost: Number(day.cost) }))
}

export function isQuiet(days: MeasuredDay[]): boolean {
  return days.every((day) => measures.every((measure) => day[measure] === 0))
}

export function useWriteMeasure() {
  const { writeCount, writeMoney } = useAdminFormats()

  return (measure: Measure, value: number) =>
    measure === 'cost' ? writeMoney(value) : writeCount(value)
}
