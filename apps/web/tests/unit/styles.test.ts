import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from 'vitest'

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
const styleFiles = files.filter((file) => file.endsWith('.css'))
const codeFiles = files.filter((file) => file.endsWith('.ts') || file.endsWith('.tsx'))

const variablesOfPackages = [
  '--anchor-width',
  '--available-height',
  '--available-width',
  '--drawer-swipe-movement-y',
  '--transform-origin',
  '--width',
]

function read(file: string) {
  return readFileSync(path.join('src', file), 'utf8')
}

function findAll(text: string, pattern: RegExp) {
  return [...text.matchAll(pattern)].map(([, name = '']) => name)
}

test('each style variable has a value', () => {
  const styles = styleFiles.map(read).join('\n')

  const variables = new Set([
    ...variablesOfPackages,
    ...findAll(styles + codeFiles.map(read).join('\n'), /(--[\w-]+)'?:/g),
  ])

  expect(findAll(styles, /var\((--[\w-]+)/g).filter((name) => !variables.has(name))).toEqual([])
})

test('each variable of the shared styles has a use', () => {
  const texts = [...styleFiles, ...codeFiles].map(read).join('\n')
  const uses = new Set(findAll(texts, /var\((--[\w-]+)/g))
  const variables = findAll(read('app/globals.css'), /^ {2}(--[\w-]+):/gm)

  expect(variables.filter((name) => !uses.has(name))).toEqual([])
})

test.each(codeFiles.filter((file) => read(file).includes('.module.css')))(
  '%s uses only classes that exist',
  (file) => {
    const code = read(file)
    const [styleFile = ''] = findAll(code, /styles from '\.\/([\w-]+\.module\.css)'/g)

    const classes = new Set(
      findAll(read(path.join(path.dirname(file), styleFile)), /\.([a-z]\w*)/gi),
    )

    expect(findAll(code, /\bstyles\.(\w+)/g).filter((name) => !classes.has(name))).toEqual([])
  },
)

test.each(styleFiles.filter((file) => !file.endsWith('globals.css')))(
  '%s takes its colours from the shared styles',
  (file) => expect(read(file)).not.toMatch(/#[\da-f]{3,8}\b/i),
)
