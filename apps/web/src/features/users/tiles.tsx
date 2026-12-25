import { useId, type ReactNode } from 'react'

import styles from './tiles.module.css'

type Tile<Value extends string> = {
  value: Value
  label: string
  description?: string
  icon?: ReactNode
}

type TilesProps<Value extends string> = {
  label: string
  type: 'checkbox' | 'radio'
  tiles: Tile<Value>[]
  chosen: readonly Value[]
  onChange: (value: Value, isChosen: boolean) => void
}

export function Tiles<Value extends string>({
  label,
  type,
  tiles,
  chosen,
  onChange,
}: TilesProps<Value>) {
  const id = useId()

  return (
    <fieldset className={styles.group}>
      <legend className={styles.label}>{label}</legend>

      <div className={styles.tiles}>
        {tiles.map((tile) => (
          <label key={tile.value} className={styles.tile}>
            <input
              className={styles.input}
              type={type}
              name={id}
              checked={chosen.includes(tile.value)}
              aria-labelledby={`${id}${tile.value}`}
              aria-describedby={tile.description && `${id}${tile.value}about`}
              onChange={(event) => onChange(tile.value, event.target.checked)}
            />

            {tile.icon}

            <span className={styles.texts}>
              <span id={`${id}${tile.value}`} className={styles.name}>
                {tile.label}
              </span>

              {tile.description && (
                <span id={`${id}${tile.value}about`} className={styles.description}>
                  {tile.description}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
