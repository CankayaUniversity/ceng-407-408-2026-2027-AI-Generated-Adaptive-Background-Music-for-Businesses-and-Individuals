'use client';

import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {message} from './api';

export interface PlaylistValues {
  title: string;
  description: string;
  isPublic: boolean;
}

/** Name, description and visibility of a playlist, for creating and editing. */
export function PlaylistForm({
  initial = {title: '', description: '', isPublic: true},
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: PlaylistValues;
  submitLabel: string;
  onSubmit: (values: PlaylistValues) => Promise<void>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <VStack gap={3}>
      <TextInput label="Name" value={values.title} onChange={title => setValues(v => ({...v, title}))} />
      <TextInput
        label="Description"
        isOptional
        value={values.description}
        onChange={description => setValues(v => ({...v, description}))}
      />
      <Switch
        label="Public"
        description="Others can see it on your profile."
        value={values.isPublic}
        onChange={isPublic => setValues(v => ({...v, isPublic}))}
      />
      {error && <Text color="secondary">{error}</Text>}
      <HStack gap={2}>
        <Button
          label={submitLabel}
          variant="primary"
          isDisabled={!values.title.trim()}
          isLoading={isBusy}
          onClick={async () => {
            setIsBusy(true);
            setError(null);
            try {
              await onSubmit(values);
            } catch (e) {
              setError(message(e));
            } finally {
              setIsBusy(false);
            }
          }}
        />
        <Button label="Cancel" variant="ghost" onClick={onCancel} />
      </HStack>
    </VStack>
  );
}
