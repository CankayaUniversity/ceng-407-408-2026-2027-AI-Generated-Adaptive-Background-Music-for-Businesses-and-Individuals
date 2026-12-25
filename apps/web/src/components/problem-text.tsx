import styles from './problem-text.module.css'

export function ProblemText({ children }: { children: string }) {
  return (
    <p className={styles.problem} role="alert">
      {children}
    </p>
  )
}
