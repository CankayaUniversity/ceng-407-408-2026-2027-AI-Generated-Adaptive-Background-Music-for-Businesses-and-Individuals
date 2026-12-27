import styles from './page-hero.module.css'

export function ActionLabel({ children }: { children: string }) {
  return <span className={styles.caption}>{children}</span>
}
