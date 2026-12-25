import styles from './tags.module.css'

export function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className={styles.tags}>
      {tags.map((tag, place) => (
        <li key={place} className={styles.tag}>
          {tag}
        </li>
      ))}
    </ul>
  )
}
