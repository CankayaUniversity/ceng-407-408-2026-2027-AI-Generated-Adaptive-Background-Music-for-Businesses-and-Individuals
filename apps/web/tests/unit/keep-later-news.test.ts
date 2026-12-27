import { expect, test } from 'vitest'

import { keepLaterNews, type News } from '../../src/features/notifications/keep-later-news'
import type { Schema } from '../../src/lib/api/schema-type'

function makeNews(createdAt: string): Schema<'Notification'> {
  return {
    id: createdAt,
    kind: 'question_read',
    created_at: createdAt,
    is_read: true,
    person: null,
    song: null,
    playlist: null,
  }
}

const later = makeNews('2026-12-24T18:31:00Z')
const newest = makeNews('2026-12-24T18:30:00.123456Z')
const older = makeNews('2026-12-23T18:30:00Z')
const oldest = makeNews('2026-12-22T18:30:00Z')

const news: News = {
  pages: [
    { items: [later, newest, older], next: 'next page' },
    { items: [oldest], next: 'last page' },
  ],
  pageParams: [null, 'next page'],
}

test('only the news after the time stays', () => {
  expect(keepLaterNews(news, newest.created_at)).toEqual({
    pages: [{ items: [later], next: null }],
    pageParams: [null],
  })
})

test('a list that is new already stays as it is', () => {
  const reloaded: News = { pages: [{ items: [later], next: null }], pageParams: [null] }

  expect(keepLaterNews(reloaded, newest.created_at)).toBe(reloaded)
})
