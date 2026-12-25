import english from './en.json'
import turkish from './tr.json'

export const languages = ['tr', 'en'] as const

export type Language = (typeof languages)[number]

export const languageNames: Record<Language, string> = { tr: 'Türkçe', en: 'English' }

export const texts: Record<Language, typeof turkish> = { tr: turkish, en: english }
