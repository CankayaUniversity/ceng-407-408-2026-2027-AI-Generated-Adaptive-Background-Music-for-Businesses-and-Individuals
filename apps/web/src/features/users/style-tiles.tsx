import { useTranslations } from 'next-intl'

import { QueryContent } from '@/components/query-content'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { LoadingTiles } from './loading-tiles'
import styles from './style-tiles.module.css'
import { Tiles } from './tiles'

type StyleTilesProps = {
  chosen: string[]
  onChange: (chosen: string[]) => void
}

const groups = [
  { kind: 'genre', label: 'genres' },
  { kind: 'artist', label: 'artists' },
] as const

function makeTiles(all: Schema<'Style'>[], kind: Schema<'StyleKind'>) {
  return all
    .filter((style) => style.kind === kind)
    .map(({ slug, name }) => ({ value: slug, label: name }))
}

export function StyleTiles({ chosen, onChange }: StyleTilesProps) {
  const text = useTranslations('users.styles')
  const query = api.useQuery('get', '/api/styles')

  function choose(slug: string, isChosen: boolean) {
    onChange(isChosen ? [...chosen, slug] : chosen.filter((other) => other !== slug))
  }

  return (
    <QueryContent query={query} loading={<LoadingTiles />}>
      {(all) => (
        <div className={styles.styles}>
          {groups.map(({ kind, label }) => (
            <Tiles
              key={kind}
              label={text(label)}
              type="checkbox"
              tiles={makeTiles(all, kind)}
              chosen={chosen}
              onChange={choose}
            />
          ))}

          <p className={styles.note}>{text('note')}</p>
        </div>
      )}
    </QueryContent>
  )
}
