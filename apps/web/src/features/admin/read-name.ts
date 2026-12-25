export function readName(names: Record<string, string>, value: string): string {
  return names[value] ?? value
}
