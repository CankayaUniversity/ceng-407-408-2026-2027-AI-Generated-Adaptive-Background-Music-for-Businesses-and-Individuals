import { songMoods, type SongName } from './songs'

const rate = 11025
const seconds = 24

const major = [
  [0, 4, 7],
  [5, 9, 12],
  [7, 11, 14],
  [0, 4, 7],
]

const minor = [
  [0, 3, 7],
  [5, 8, 12],
  [3, 7, 10],
  [0, 3, 7],
]

const addresses = new Map<SongName, string>()

function writeHeader(view: DataView, size: number) {
  const writeWord = (place: number, word: string) =>
    [...word].forEach((letter, step) => view.setUint8(place + step, letter.charCodeAt(0)))

  writeWord(0, 'RIFF')
  view.setUint32(4, 36 + size, true)
  writeWord(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeWord(36, 'data')
  view.setUint32(40, size, true)
}

function makeSound(name: SongName): Blob {
  const { valence, energy } = songMoods[name]
  const base = 196 * 2 ** ((name.length % 7) / 12)
  const chords = valence >= 0 ? major : minor
  const beat = 0.9 - 0.4 * energy
  const view = new DataView(new ArrayBuffer(44 + rate * seconds * 2))

  writeHeader(view, rate * seconds * 2)

  for (let step = 0; step < rate * seconds; step += 1) {
    const time = step / rate
    const chord = chords[Math.floor(time / (beat * 4)) % chords.length] ?? []
    const swell = 0.5 - 0.5 * Math.cos((2 * Math.PI * (time % beat)) / beat)
    const notes = chord.map((note) => Math.sin(2 * Math.PI * base * 2 ** (note / 12) * time))
    const value = notes.reduce((sum, note) => sum + note, 0) / 3
    const fade = Math.min(1, time / 1.5, (seconds - time) / 1.5)

    view.setInt16(44 + step * 2, 5000 * value * (0.55 + 0.45 * swell) * fade, true)
  }

  return new Blob([view], { type: 'audio/wav' })
}

export function findSampleAudio(name: SongName): string {
  const address = addresses.get(name) ?? URL.createObjectURL(makeSound(name))

  addresses.set(name, address)

  return address
}
