export function short(value: number): number {
  return Math.round(value * 10) / 10
}

export function drawCircle(x: number, y: number, radius: number): string {
  const size = short(radius)
  const across = short(2 * radius)

  return `M${short(x - radius)} ${short(y)}a${size} ${size} 0 1 0 ${across} 0a${size} ${size} 0 1 0 ${-across} 0Z`
}

export function drawBar(x: number, y: number, width: number, height: number): string {
  const corner = short(Math.min(width, height) / 2)
  const across = short(width - 2 * corner)
  const down = short(height - 2 * corner)
  const turn = `a${corner} ${corner} 0 0 1`

  return [
    `M${short(x + corner)} ${short(y)}h${across}`,
    `${turn} ${corner} ${corner}v${down}`,
    `${turn} ${-corner} ${corner}h${-across}`,
    `${turn} ${-corner} ${-corner}v${-down}`,
    `${turn} ${corner} ${-corner}Z`,
  ].join('')
}

export function drawWave(level: number, height: number, shift = 0): string {
  return `M${short(-50 - shift)} ${short(level)}q25 ${short(-height)} 50 0t50 0t50 0t50 0t50 0t50 0V110H-60Z`
}

export function drawArch(middle: number, base: number, width: number, height: number): string {
  const half = short(width / 2)

  return `M${short(middle - half)} ${base}V${short(base - height + half)}a${half} ${half} 0 0 1 ${short(width)} 0V${base}Z`
}

export function drawDiamond(x: number, y: number, radius: number): string {
  return `M${short(x)} ${short(y - radius)}L${short(x + radius)} ${short(y)}L${short(x)} ${short(y + radius)}L${short(x - radius)} ${short(y)}Z`
}

export function drawBox(x: number, y: number, right: number, bottom: number): string {
  return `M${short(x)} ${short(y)}H${short(right)}V${short(bottom)}H${short(x)}Z`
}

export function repeat<Item>(count: number, make: (place: number) => Item): Item[] {
  return Array.from({ length: count }, (_, place) => make(place))
}
