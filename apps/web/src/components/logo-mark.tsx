import { logoBars } from './logo-bars'

export function LogoMark() {
  return (
    <svg viewBox="213 199 348 296" fill="currentColor" aria-hidden="true">
      {logoBars.map(({ name, x, y, width, height }) => (
        <rect key={name} x={x} y={y} width={width} height={height} rx={width / 2} />
      ))}
    </svg>
  )
}
