import { logoBars } from './logo-bars'

type WaveBarsProps = {
  className: string | undefined
  barClassName: string | undefined
  onEnd?: () => void
}

const lastBar = logoBars.length - 1

export function WaveBars({ className, barClassName, onEnd }: WaveBarsProps) {
  return (
    <svg className={className} viewBox="203 189 368 316" aria-hidden="true">
      {logoBars.map(({ name, x, y, width, height, colors }, place) => (
        <rect
          key={name}
          className={barClassName}
          x={x}
          y={y}
          width={width}
          height={height}
          rx={width / 2}
          fill={colors[1]}
          onAnimationEnd={place === lastBar ? onEnd : undefined}
        />
      ))}
    </svg>
  )
}
