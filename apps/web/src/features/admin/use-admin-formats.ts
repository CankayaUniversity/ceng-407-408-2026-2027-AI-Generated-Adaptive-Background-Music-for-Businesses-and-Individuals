import { useFormatter, useTranslations } from 'next-intl'

import { useTimeTexts } from '@/lib/use-time-texts'

const currency = 'USD'

export function useAdminFormats() {
  const format = useFormatter()
  const { writeMoment } = useTimeTexts()
  const text = useTranslations('admin.formats')

  return {
    writeCount: (count: number) => format.number(count),

    writeMoney: (amount: number | string) =>
      format.number(Number(amount), { style: 'currency', currency }),

    writeExactMoney: (amount: string) =>
      format.number(Number(amount), { style: 'currency', currency, maximumFractionDigits: 4 }),

    writeShare: (share: number) => format.number(share, { style: 'percent' }),

    writeSeconds: (seconds: number) =>
      text('seconds', { value: format.number(seconds, { maximumFractionDigits: 1 }) }),

    writeMoment,

    writeDay: (day: string) => format.dateTime(new Date(day), { dateStyle: 'medium' }),

    writeShortDay: (day: string) =>
      format.dateTime(new Date(day), { day: 'numeric', month: 'short' }),
  }
}
