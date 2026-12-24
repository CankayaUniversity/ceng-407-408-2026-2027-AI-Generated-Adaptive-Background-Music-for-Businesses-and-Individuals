import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from 'vitest'

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
const styleFiles = files.filter((file) => file.endsWith('.css'))
const codeFiles = files.filter((file) => file.endsWith('.ts') || file.endsWith('.tsx'))

function read(file: string) {
  return readFileSync(path.join('src', file), 'utf8')
}

function findAll(text: string, pattern: RegExp) {
  return [...text.matchAll(pattern)].map(([, name = '']) => name)
}

test('each style variable has a value', () => {
  const styles = styleFiles.map(read).join('\n')
  const variables = new Set(findAll(styles + codeFiles.map(read).join('\n'), /(--[\w-]+)'?:/g))

  expect(findAll(styles, /var\((--[\w-]+)/g).filter((name) => !variables.has(name))).toEqual([])
})

test.each(codeFiles.filter((file) => read(file).includes('.module.css')))(
  '%s uses only classes that exist',
  (file) => {
    const code = read(file)
    const [styleFile = ''] = findAll(code, /from '\.\/([\w-]+\.module\.css)'/g)

    const classes = new Set(
      findAll(read(path.join(path.dirname(file), styleFile)), /\.([a-z]\w*)/gi),
    )

    expect(findAll(code, /\bstyles\.(\w+)/g).filter((name) => !classes.has(name))).toEqual([])
  },
)
