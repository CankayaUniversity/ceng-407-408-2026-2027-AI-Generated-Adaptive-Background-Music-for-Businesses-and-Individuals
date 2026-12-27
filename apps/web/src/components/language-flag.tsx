import type { Language } from '@/locales/languages'

export function LanguageFlag({ language }: { language: Language }) {
  return (
    <svg viewBox="0 0 36 24" aria-hidden="true">
      {language === 'tr' ? (
        <>
          <path fill="#e30a17" d="M0 0h36v24H0z" />

          <circle fill="white" cx="13" cy="12" r="6" />

          <circle fill="#e30a17" cx="14.5" cy="12" r="4.8" />

          <path fill="white" d="m18.7 12 5.5-1.9-3.4 4.9V9l3.4 4.9Z" />
        </>
      ) : (
        <>
          <path fill="#012169" d="M0 0h36v24H0z" />

          <path stroke="white" strokeWidth="5" d="m0 0 36 24M36 0 0 24" />

          <path stroke="#c8102e" strokeWidth="2" d="m0 0 36 24M36 0 0 24" />

          <path stroke="white" strokeWidth="8" d="M18 0v24M0 12h36" />

          <path stroke="#c8102e" strokeWidth="4.5" d="M18 0v24M0 12h36" />
        </>
      )}
    </svg>
  )
}
