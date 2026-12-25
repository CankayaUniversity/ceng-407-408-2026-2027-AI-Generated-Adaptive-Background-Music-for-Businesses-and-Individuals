import type { AdminTexts } from './admin-texts'
import type { Language, texts } from './languages'

declare module 'next-intl' {
  interface AppConfig {
    Locale: Language
    Messages: (typeof texts)[Language] & { admin: AdminTexts }
  }
}
