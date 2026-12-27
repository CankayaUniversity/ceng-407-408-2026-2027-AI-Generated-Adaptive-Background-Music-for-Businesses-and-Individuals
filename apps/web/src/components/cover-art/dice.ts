export type Dice = () => number

const largest = 2 ** 32

function mixLetters(text: string): number {
  return [...text].reduce(
    (mixed, letter) => Math.imul(mixed ^ (letter.codePointAt(0) ?? 0), 0x01000193),
    0x811c9dc5,
  )
}

export function createDice(text: string): Dice {
  let state = mixLetters(text)

  return () => {
    state = (state + 0x6d2b79f5) | 0

    const first = Math.imul(state ^ (state >>> 15), state | 1)
    const second = first ^ (first + Math.imul(first ^ (first >>> 7), first | 61))

    return ((second ^ (second >>> 14)) >>> 0) / largest
  }
}
