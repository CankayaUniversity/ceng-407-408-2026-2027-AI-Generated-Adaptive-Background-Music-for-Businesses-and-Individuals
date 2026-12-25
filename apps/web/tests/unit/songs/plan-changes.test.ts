import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { changePlan, readPlanChanges } from '../../../src/features/songs/plan-changes'

import { allowSaving } from '../allow-saving'

const saved = new Map<string, string>()
const changes = { plan: 'morning', descriptions: { 2: 'Soft piano' }, removed: [4] }
const nothing = { plan: 'morning', descriptions: {}, removed: [] }

beforeEach(() => {
  saved.clear()
  allowSaving()

  vi.stubGlobal('window', {
    localStorage: {
      getItem: (name: string) => saved.get(name) ?? null,
      setItem: (name: string, text: string) => saved.set(name, text),
    },
  })
})

afterEach(() => vi.unstubAllGlobals())

test('the changes of a plan come back', () => {
  changePlan('ayse', 'morning', () => changes)

  expect(readPlanChanges('ayse', 'morning')).toEqual(changes)
})

test('each change starts from the last one', () => {
  changePlan('ayse', 'morning', () => nothing)
  changePlan('ayse', 'morning', (current) => ({ ...current, removed: [...current.removed, 4] }))
  changePlan('ayse', 'morning', (current) => ({ ...current, descriptions: { 2: 'Soft piano' } }))

  expect(readPlanChanges('ayse', 'morning')).toEqual(changes)
})

test('another plan and another person start without changes', () => {
  changePlan('ayse', 'morning', () => changes)

  expect(readPlanChanges('ayse', 'evening')).toEqual({ ...nothing, plan: 'evening' })
  expect(readPlanChanges('mehmet', 'morning')).toEqual(nothing)
})

test.each([
  '',
  'null',
  '[]',
  '{"plan":"morning"}',
  '{"plan":"morning","descriptions":{"2":5},"removed":[]}',
  '{"plan":"morning","descriptions":{},"removed":["4"]}',
])('a damaged text %j starts without changes', (text) => {
  changePlan('ayse', 'morning', () => changes)
  saved.forEach((_, name) => saved.set(name, text))

  expect(readPlanChanges('ayse', 'morning')).toEqual(nothing)
})
