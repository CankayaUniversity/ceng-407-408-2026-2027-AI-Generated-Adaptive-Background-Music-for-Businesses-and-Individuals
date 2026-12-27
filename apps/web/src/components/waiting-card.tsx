import { StepCard } from './step-card'
import styles from './waiting-card.module.css'
import { WaveBars } from './wave-bars'

type WaitingCardProps = {
  title: string
  description: string
}

export function WaitingCard({ title, description }: WaitingCardProps) {
  return (
    <StepCard>
      <div className={styles.waiting}>
        <WaveBars className={styles.bars} barClassName={styles.bar} />

        <div>
          <h2 className={styles.title}>{title}</h2>

          <p className={styles.description}>{description}</p>
        </div>
      </div>
    </StepCard>
  )
}
