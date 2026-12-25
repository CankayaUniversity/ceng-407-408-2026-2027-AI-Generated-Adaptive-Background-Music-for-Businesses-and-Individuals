import { logoBars } from './logo-bars'

export function drawLogoBars(id: string) {
  return logoBars.map(({ name, x, y, width, height, colors, waves }) => (
    <g key={name}>
      <clipPath id={`${id}${name}`}>
        <rect x={x} y={y} width={width} height={height} rx={width / 2} />
      </clipPath>

      <g clipPath={`url(#${id}${name})`}>
        <rect x={x} y={y} width={width} height={height} fill={colors[0]} />

        <path d={waves[0]} fill={colors[1]} />

        <path d={waves[1]} fill={colors[2]} />
      </g>
    </g>
  ))
}
