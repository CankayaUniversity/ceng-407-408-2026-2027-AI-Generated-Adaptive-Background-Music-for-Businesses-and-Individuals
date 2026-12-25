import type { ReactNode } from 'react'

import type { LegalSectionText } from '@/locales/legal-texts'

import styles from './legal-section.module.css'

type LegalSectionProps = {
  section: LegalSectionText
  children: ReactNode
}

export function LegalSection({ section, children }: LegalSectionProps) {
  return (
    <section id={section.id} className={styles.section}>
      <h2 className={styles.title}>{section.title}</h2>

      {section.content.map((block) =>
        typeof block === 'string' ? (
          <p key={block}>{block}</p>
        ) : (
          <ul key={block.join()} className={styles.points}>
            {block.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ),
      )}

      {children}
    </section>
  )
}
