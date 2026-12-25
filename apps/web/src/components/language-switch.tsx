import { useLocale, useTranslations } from 'next-intl'

import { changeLanguage } from '@/locales/change-language'
import { languageNames, languages } from '@/locales/languages'

import styles from './language-switch.module.css'

export function LanguageSwitch() {
  const text = useTranslations('shared')
  const openLanguage = useLocale()

  return (
    <form action={changeLanguage} className={styles.languages} aria-label={text('language')}>
      {languages.map((language) => (
        <button
          key={language}
          className={styles.language}
          name="language"
          value={language}
          lang={language}
          aria-pressed={language === openLanguage}
        >
          {languageNames[language]}
        </button>
      ))}
    </form>
  )
}
