import styles from './play-symbol.module.css'

export function PlaySymbol({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg className={styles.symbol} viewBox="0 0 24 24" aria-hidden="true">
      {isPlaying ? (
        <>
          <path d="M6.5 5h3v14h-3Z" />

          <path d="M14.5 5h3v14h-3Z" />
        </>
      ) : (
        <path d="M7.25 5 20 12 7.25 19Z" />
      )}
    </svg>
  )
}
