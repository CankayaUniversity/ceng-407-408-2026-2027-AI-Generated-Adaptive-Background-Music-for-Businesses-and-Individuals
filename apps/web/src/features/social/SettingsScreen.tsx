'use client';

import {useState} from 'react';
import NextLink from 'next/link';
import {useRouter} from 'next/navigation';
import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {Button} from '@astryxdesign/core/Button';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {message, social, type Settings} from './api';
import {Section} from './lists';
import {Page} from './Page';
import {useSession} from './SessionProvider';
import {useResource} from './useResource';

const toggles: Array<{key: keyof Settings; label: string; description: string}> = [
  {key: 'privateProfile', label: 'Private profile', description: 'People who do not follow you cannot see your songs and playlists. Anyone can still follow.'},
  {key: 'showHistory', label: 'Keep listening history', description: 'Save the songs you play to Listening History.'},
  {key: 'notifyFollowers', label: 'New follower notifications', description: 'Tell me when someone follows me.'},
  {key: 'emailNews', label: 'Email news', description: 'The demo sends no email; the choice is only saved.'},
];

export function SettingsScreen() {
  const {me, error, setMe} = useSession();
  const router = useRouter();
  const blocked = useResource(social.blocks);
  const [isDeleting, setIsDeleting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  if (!me) {
    return <Page title="Settings" error={error} isLoading />;
  }

  const change = async (key: keyof Settings, value: boolean) => {
    setFailure(null);
    try {
      const settings = await social.saveSettings({...me.settings, [key]: value});
      setMe({...me, settings});
    } catch (e) {
      setFailure(message(e));
    }
  };

  const links = [
    {label: 'Edit profile', href: '/profile/edit', description: 'Name, username, bio and music you like.'},
    ...(me.kind === 'business'
      ? [{label: 'Venue profile', href: '/venue', description: 'The music identity of your venue.'}]
      : []),
    {label: 'Plan & Usage', href: '/plan', description: 'Your plan and its limits (sample data).'},
    {label: 'Help and contact', href: '/help', description: 'Questions and a contact form.'},
  ];

  return (
    <Page title="Settings" error={failure}>
      <Section title="Account">
        <List hasDividers edge="flush">
          {links.map(link => (
            <ListItem key={link.href} itemKey={link.href} label={link.label} description={link.description} href={link.href} />
          ))}
        </List>
      </Section>
      <Section title="Privacy and notifications">
        <VStack gap={4}>
          {toggles.map(t => (
            <Switch key={t.key} label={t.label} description={t.description} value={me.settings[t.key]} onChange={on => change(t.key, on)} />
          ))}
        </VStack>
      </Section>
      <Section title="Blocked profiles" isEmpty={!blocked.data?.length} empty="You have not blocked anyone.">
        <List hasDividers edge="flush">
          {(blocked.data ?? []).map(b => (
            <ListItem
              key={b.username}
              itemKey={b.username}
              label={b.name}
              description={`@${b.username}`}
              endContent={
                <Button
                  label="Unblock"
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await social.block(b.username, false);
                    blocked.reload();
                  }}
                />
              }
            />
          ))}
        </List>
      </Section>
      <Section title="Your data">
        <Text type="supporting">
          Download everything the app stores about you, or delete the account with its songs, playlists and history.
        </Text>
        <HStack gap={2} wrap="wrap">
          {/* A plain link: the browser saves the file the server sends. */}
          <Button label="Download my data" variant="secondary" href={social.exportUrl} as="a" />
          <Button
            label="Sign out"
            variant="ghost"
            onClick={async () => {
              await social.logout();
              setMe(null);
              router.replace('/onboarding');
            }}
          />
          <Button label="Delete account" variant="destructive" onClick={() => setIsDeleting(true)} />
        </HStack>
        <Text type="supporting">
          There are no passwords in this demo, so signing out leaves the account behind for good.
        </Text>
      </Section>
      <Button label="Blocked and reports" variant="ghost" href="/report" as={NextLink} />
      <AlertDialog
        isOpen={isDeleting}
        onOpenChange={setIsDeleting}
        title="Delete your account?"
        description="Your songs, playlists, likes and history are removed. This cannot be undone."
        actionLabel="Delete account"
        actionVariant="destructive"
        onAction={async () => {
          await social.deleteMe();
          setIsDeleting(false);
          setMe(null);
          router.replace('/onboarding');
        }}
      />
    </Page>
  );
}
