import type { LegalTopic } from '@/lib/legal-links'

import type { Language } from './languages'
import english from './legal/en.json'
import englishNotices from './legal/notices.en.json'
import turkishNotices from './legal/notices.tr.json'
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

type LegalTexts = Record<LegalTopic, LegalDocument>

export const legalTexts: Record<Language, LegalTexts> = {
  tr: { ...turkish, ...turkishNotices },
  en: { ...english, ...englishNotices },
}
