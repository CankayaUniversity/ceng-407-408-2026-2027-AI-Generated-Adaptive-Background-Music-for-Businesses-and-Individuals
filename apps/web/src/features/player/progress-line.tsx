import { usePlayer } from '@/lib/player/player'

export function ProgressLine({ className }: { className: string | undefined }) {
  const progress = usePlayer(({ position, length }) =>
    length > 0 ? Math.min(1, position / length) : 0,
  )

  return (
    <div className={className} aria-hidden="true">
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  )
}
