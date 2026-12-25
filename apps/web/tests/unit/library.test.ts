import { expect, test } from 'vitest'

import { arrange, simplify, type Sort } from '../../src/features/library/arrange'

const songs = [
  { title: 'Çay saati', maker: 'Işıl' },
  { title: 'İlk ışık', maker: 'Kule Kahve' },
  { title: 'Zaman 10', maker: 'Deniz' },
  { title: 'Zaman 9', maker: 'Deniz' },
  { title: 'Dalga', maker: 'Şükrü' },
]

function show(words: string, sort: Sort): string[] {
  return arrange(songs, { words, sort, language: 'tr', readNames: (song) => song }).map(
    ({ title }) => title,
  )
}

test.each([
  ['İLK IŞIK', 'ilk isik'],
  ['ilk ışık', 'ilk isik'],
  ['Çağ Öğün Üzüm', 'cag ogun uzum'],
])('the search reads %s as %s', (words, simple) => {
  expect(simplify(words)).toBe(simple)
})

test.each([
  ['isik', ['İlk ışık']],
  [' ISIL ', ['Çay saati']],
  ['deniz', ['Zaman 10', 'Zaman 9']],
  ['nothing', []],
])('the words %s find names and makers', (words, titles) => {
  expect(show(words, 'newest')).toEqual(titles)
})

test('the list has the wanted order', () => {
  expect(show('', 'newest')).toEqual(songs.map(({ title }) => title))
  expect(show('', 'oldest')[0]).toBe('Dalga')
  expect(show('', 'title')).toEqual(['Çay saati', 'Dalga', 'İlk ışık', 'Zaman 9', 'Zaman 10'])
})
