import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import ts from 'typescript'
import { expect, test } from 'vitest'

import { generatedFiles } from '../../generated-files.mjs'

const folderFiles = ['src', 'tests'].flatMap((folder) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((file) => path.join(folder, file)),
)

const files = [...readdirSync('.'), ...folderFiles]
  .map((file) => file.replaceAll(path.sep, '/'))
  .filter((file) => /\.(ts|tsx|mjs|css)$/.test(file) && !generatedFiles.includes(file))

function listTokens(node: ts.Node, source: ts.SourceFile): ts.Node[] {
  const children = node.getChildren(source)

  return children.length === 0 ? [node] : children.flatMap((child) => listTokens(child, source))
}

function findCodeComments(file: string, code: string) {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest)

  return listTokens(source, source)
    .map((token) => code.slice(token.pos, token.getStart(source)).trim())
    .filter((text) => text !== '')
}

function findComments(file: string, code: string) {
  return file.endsWith('.css') ? (code.match(/\/\*.*/g) ?? []) : findCodeComments(file, code)
}

test.each(files)('%s has no comment', (file) => {
  expect(findComments(file, readFileSync(file, 'utf8'))).toEqual([])
})

test.each([
  ['line.ts', 'const size = 1 // small', '// small'],
  ['last-line.mjs', 'export default {}\n// small', '// small'],
  ['block.ts', '/** Adds one. */\nfunction add() {}', '/** Adds one. */'],
  ['suppression.ts', '// @ts-expect-error\nadd()', '// @ts-expect-error'],
  ['element.tsx', '<p>{/* small */}</p>', '/* small */'],
  ['after-text.tsx', "<p>Don't {/* small */}</p>", '/* small */'],
  ['style.css', '.a { color: red; /* warm */ }', '/* warm */ }'],
])('the check finds the comment in %s', (file, code, comment) => {
  expect(findComments(file, code)).toEqual([comment])
})

test.each([
  ['address.ts', "const address = 'https://localhost'"],
  ['pattern.ts', 'const pattern = /[/*]//2'],
  ['template.ts', 'const path = `/*${name}//`'],
  ['text.tsx', '<p>https://localhost</p>'],
])('the check allows the code in %s', (file, code) => {
  expect(findComments(file, code)).toEqual([])
})
