'use client';

import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {VStack} from '@astryxdesign/core/Layout';
import {SelectableCard} from '@astryxdesign/core/SelectableCard';
import {Text} from '@astryxdesign/core/Text';

/** Pick any number of short options. */
export function ChoiceGrid({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <VStack gap={3}>
      <Heading level={3}>{title}</Heading>
      <Grid columns={{minWidth: 140, repeat: 'fill'}} gap={2}>
        {options.map(option => (
          <SelectableCard
            key={option}
            label={option}
            padding={3}
            isSelected={selected.includes(option)}
            onChange={on => onChange(on ? [...selected, option] : selected.filter(o => o !== option))}>
            <Text>{option}</Text>
          </SelectableCard>
        ))}
      </Grid>
    </VStack>
  );
}
