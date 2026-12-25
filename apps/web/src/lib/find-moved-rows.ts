export type RowPlaces<Row> = ReadonlyMap<Row, number>

export function findMovedRows<Row>(
  earlier: RowPlaces<Row>,
  current: RowPlaces<Row>,
): Map<Row, number> {
  const kept = [...earlier.keys()].filter((row) => current.has(row))
  const known = [...current.keys()].filter((row) => earlier.has(row))
  const isSameOrder = kept.every((row, place) => row === known[place])
  const isSmallChange = earlier.size - kept.length <= 1

  if (!isSameOrder || !isSmallChange) {
    return new Map()
  }

  const distances = kept.map(
    (row) => [row, (earlier.get(row) ?? 0) - (current.get(row) ?? 0)] as const,
  )

  return new Map(distances.filter(([, distance]) => distance !== 0))
}
