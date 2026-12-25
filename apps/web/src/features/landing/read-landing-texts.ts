import { getTranslations } from 'next-intl/server'

export async function readLandingTexts() {
  const text = await getTranslations('landing')

  return {
    title: text.markup('title', { accent: (words) => words }),
    description: text('description'),
  }
}
