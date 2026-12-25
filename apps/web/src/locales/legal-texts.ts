import type { Language } from './languages'
import english from './legal/en.json'
import turkish from './legal/tr.json'

type Paragraph = string
type Points = string[]

export type LegalSectionText = {
  id: string
  title: string
  content: (Paragraph | Points)[]
}

export type LegalDocument = {
  description: string
  sections: LegalSectionText[]
}

type LegalTexts = Record<'terms' | 'privacy', LegalDocument>

export const legalTexts: Record<Language, LegalTexts> = { tr: turkish, en: english }
