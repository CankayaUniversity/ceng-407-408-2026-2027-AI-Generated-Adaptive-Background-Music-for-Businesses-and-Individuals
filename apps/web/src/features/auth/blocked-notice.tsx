import { Contact } from './contact'
import styles from './notice.module.css'

type BlockedNoticeProps = {
  message: string
  contactEmail: string | null
}

export function BlockedNotice({ message, contactEmail }: BlockedNoticeProps) {
  return (
    <div className={styles.notice} role="alert">
      <p>{message}</p>

      <Contact email={contactEmail} />
    </div>
  )
}
