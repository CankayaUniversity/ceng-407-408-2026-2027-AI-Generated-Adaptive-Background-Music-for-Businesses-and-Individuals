export function findInitials(name: string, language: string): string {
  const words = name.trim().split(/\s+/)
  const ends = words.length > 1 ? [words.at(0), words.at(-1)] : words

  return ends
    .map((word = '') => [...word].at(0))
    .join('')
    .toLocaleUpperCase(language)
}
