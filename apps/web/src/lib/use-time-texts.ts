import { useFormatter } from 'next-intl'

export function useTimeTexts() {
  const format = useFormatter()

  return {
    writeMoment: (moment: string) =>
      format.dateTime(new Date(moment), { dateStyle: 'medium', timeStyle: 'short' }),

    writeTime: (moment: string) =>
      format.dateTime(new Date(moment), { hour: '2-digit', minute: '2-digit' }),
  }
}
