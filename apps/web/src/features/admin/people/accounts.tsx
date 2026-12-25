import { keepPreviousData } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { SearchField } from '@/components/search-field'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'
import { longestSearch } from '@/lib/limits'
import { useSettledValue } from '@/lib/use-settled-value'

import { RecordList } from '../parts/record-list'

import { AccountRecord } from './account-record'
import { AccountWindows, type AccountWindow } from './account-windows'

export function Accounts({ firstWords }: { firstWords: string }) {
  const text = useTranslations('admin.people')
  const [words, setWords] = useState(firstWords)
  const [window, setWindow] = useState<AccountWindow | null>(null)
  const settledWords = useSettledValue(words).trim().slice(0, longestSearch)

  const accounts = api.useInfiniteQuery(
    'get',
    '/api/admin/accounts',
    { params: { query: { words: settledWords } } },
    { ...pageByPage, placeholderData: keepPreviousData },
  )

  return (
    <>
      <SearchField
        label={text('search')}
        example={text('search')}
        value={words}
        onChange={setWords}
      />

      <RecordList
        label={text('accounts')}
        empty={{ title: text('empty'), description: text('emptyDescription') }}
        query={accounts}
      >
        {(account) => (
          <AccountRecord
            key={account.id}
            account={account}
            onOpen={(name) => setWindow({ name, account, isOpen: true })}
          />
        )}
      </RecordList>

      <AccountWindows
        window={window}
        onClose={() => setWindow((last) => last && { ...last, isOpen: false })}
      />
    </>
  )
}
