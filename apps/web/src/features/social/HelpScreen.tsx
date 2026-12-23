'use client';

import {useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {SHORTCUTS} from '../player/useShortcuts';
import {message, social} from './api';
import {Section} from './lists';
import {Page} from './Page';

const questions = [
  ['How is a song made?', 'Analyze a photo of your room, pick a mood on Generate, plan five songs and generate the ones you want.'],
  ['Why did generating fail?', 'Music generation needs an ElevenLabs key in apps/demo/.env. Each song also uses credits.'],
  ['What happens to my photo?', 'It is sent to the vision AI to read the mood. The app does not store it.'],
  ['What are the sample accounts?', 'Invented profiles with short synthesized loops, so there is something to try.'],
  ['How do I delete my data?', 'Settings has both “Download my data” and “Delete account”.'],
];

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function HelpScreen() {
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [result, setResult] = useState<{ok: boolean; text: string} | null>(null);
  const isValid = EMAIL.test(email) && subject.trim() !== '' && body.trim().length >= 5;

  return (
    <Page title="Help and contact">
      <Section title="Common questions">
        <List hasDividers edge="flush">
          {questions.map(([q, a]) => (
            <ListItem key={q} itemKey={q} label={q} description={a} />
          ))}
        </List>
      </Section>
      <Section title="Keyboard shortcuts">
        <List hasDividers edge="flush">
          {SHORTCUTS.map(([keys, what]) => (
            <ListItem key={keys} itemKey={keys} label={what} endContent={<Text type="supporting">{keys}</Text>} />
          ))}
        </List>
      </Section>
      <Section title="Contact us">
        <VStack gap={4}>
          {result && <Banner status={result.ok ? 'success' : 'error'} title={result.text} />}
          <TextInput label="Your email" type="email" value={email} onChange={setEmail} />
          <TextInput label="Subject" value={subject} onChange={setSubject} />
          <TextArea label="Message" rows={5} maxLength={2000} value={body} onChange={setBody} />
          <HStack>
            <Button
              label="Send message"
              variant="primary"
              isDisabled={!isValid}
              isLoading={isBusy}
              onClick={async () => {
                setIsBusy(true);
                try {
                  await social.contact({email, subject, body});
                  setResult({ok: true, text: 'Your message was saved. The demo does not send email.'});
                  setSubject('');
                  setBody('');
                } catch (e) {
                  setResult({ok: false, text: message(e)});
                } finally {
                  setIsBusy(false);
                }
              }}
            />
          </HStack>
        </VStack>
      </Section>
    </Page>
  );
}
