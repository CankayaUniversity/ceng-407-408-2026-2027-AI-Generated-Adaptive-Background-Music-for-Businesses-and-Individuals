import english from './admin/en.json'
import turkish from './admin/tr.json'
import type { Language } from './languages'

export type AdminTexts = typeof turkish

export type AdminPageName = keyof AdminTexts['pages']

export const adminTexts: Record<Language, AdminTexts> = { tr: turkish, en: english }
