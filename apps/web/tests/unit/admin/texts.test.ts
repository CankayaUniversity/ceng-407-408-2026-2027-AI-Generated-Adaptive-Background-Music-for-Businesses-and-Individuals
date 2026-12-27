import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from 'vitest'

const places = ['app/[door]', 'features/admin', 'locales'].map((place) => path.normalize(place))

test('only the admin area reads the admin texts', () => {
  const users = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file))
    .filter((file) => !places.some((place) => file.startsWith(place)))
    .filter((file) => /\('admin[.']|admin-texts/.test(readFileSync(path.join('src', file), 'utf8')))

  expect(users).toEqual([])
})
