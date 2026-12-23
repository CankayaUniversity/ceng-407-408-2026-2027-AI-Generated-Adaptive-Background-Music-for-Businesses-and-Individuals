'use client';

import {useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {GENRES} from '../venue/options';
import {message, social, type Account} from './api';
import {ChoiceGrid} from './ChoiceGrid';
import {Page} from './Page';
import {useSession} from './SessionProvider';

function EditForm({me, onSaved}: {me: Account; onSaved: (account: Account) => void}) {
  const [values, setValues] = useState({
    name: me.name,
    username: me.username,
    bio: me.bio,
    city: me.city,
    venueType: me.venueType,
    genres: me.genres,
    moods: me.moods,
  });
  const [status, setStatus] = useState<{ok: boolean; text: string} | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const set = (field: keyof typeof values) => (value: string) => {
    setStatus(null);
    setValues(v => ({...v, [field]: value}));
  };

  return (
    <VStack gap={5}>
      {status && (
        <Banner status={status.ok ? 'success' : 'error'} title={status.text} />
      )}
      <Card padding={6}>
        <VStack gap={4}>
          <TextInput label={me.kind === 'business' ? 'Venue name' : 'Name'} value={values.name} onChange={set('name')} />
          <TextInput label="Username" description="3 to 20 characters: small letters, numbers and _" value={values.username} onChange={set('username')} />
          <TextInput label="City" isOptional value={values.city} onChange={set('city')} />
          {me.kind === 'business' && (
            <TextInput label="Venue type" isOptional value={values.venueType} onChange={set('venueType')} />
          )}
          <TextArea label="Bio" isOptional rows={3} maxLength={300} value={values.bio} onChange={set('bio')} />
        </VStack>
      </Card>
      <ChoiceGrid
        title="Music you like"
        options={GENRES}
        selected={values.genres}
        onChange={genres => setValues(v => ({...v, genres: genres.slice(0, 12)}))}
      />
      <HStack>
        <Button
          label="Save changes"
          variant="primary"
          isDisabled={!values.name.trim()}
          isLoading={isBusy}
          onClick={async () => {
            setIsBusy(true);
            try {
              onSaved(await social.editMe(values));
              setStatus({ok: true, text: 'Profile saved'});
            } catch (e) {
              setStatus({ok: false, text: message(e)});
            } finally {
              setIsBusy(false);
            }
          }}
        />
      </HStack>
    </VStack>
  );
}

export function EditProfileScreen() {
  const {me, error, setMe} = useSession();
  return (
    <Page title="Edit profile" error={error} isLoading={!me}>
      {me && <EditForm me={me} onSaved={setMe} />}
    </Page>
  );
}
