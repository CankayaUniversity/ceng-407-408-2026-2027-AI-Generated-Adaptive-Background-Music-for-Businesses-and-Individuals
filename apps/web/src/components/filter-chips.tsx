import { ChipGroup, type ChipChoice } from './chip-group'

type FilterChipsProps<Value extends string> = {
  label: string
  choices: ChipChoice<Value>[]
  value: Value
  onChange: (value: Value) => void
}

export function FilterChips<Value extends string>({
  label,
  choices,
  value,
  onChange,
}: FilterChipsProps<Value>) {
  return (
    <ChipGroup
      label={label}
      isFilter
      type="radio"
      choices={choices}
      chosen={[value]}
      onChange={onChange}
    />
  )
}
