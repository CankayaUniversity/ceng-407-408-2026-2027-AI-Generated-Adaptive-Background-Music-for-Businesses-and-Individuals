'use client';

import {useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {Selector} from '@astryxdesign/core/Selector';
import {TextArea} from '@astryxdesign/core/TextArea';
import {message, social, type ReportInput} from './api';
import {Section} from './lists';
import {Page} from './Page';
import {useResource} from './useResource';

const reasons = [
  {value: 'spam', label: 'Spam'},
  {value: 'offensive', label: 'Offensive or harmful'},
  {value: 'copyright', label: 'Copyright problem'},
  {value: 'impersonation', label: 'Pretends to be someone else'},
  {value: 'other', label: 'Something else'},
];

/** Report a song, playlist or profile (from its page), and manage blocked profiles. */
export function ReportScreen() {
  const params = useSearchParams();
  const type = params.get('type') as ReportInput['targetType'] | null;
  const id = params.get('id');
  const blocked = useResource(social.blocks);
  const [reason, setReason] = useState<ReportInput['reason']>('spam');
  const [details, setDetails] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [result, setResult] = useState<{ok: boolean; text: string} | null>(null);

  return (
    <Page title="Report and block" subtitle="Tell us about a problem, or hide a profile from your app.">
      {result && <Banner status={result.ok ? 'success' : 'error'} title={result.text} />}
      {type && id ? (
        <Section title={`Report ${type === 'user' ? 'profile' : type}: ${params.get('title') ?? id}`}>
          <VStack gap={4}>
            <Selector label="Reason" options={reasons} value={reason} onChange={v => setReason(v as ReportInput['reason'])} />
            <TextArea label="Details" isOptional rows={3} maxLength={300} value={details} onChange={setDetails} />
            <HStack>
              <Button
                label="Send report"
                variant="primary"
                isLoading={isBusy}
                isDisabled={result?.ok}
                onClick={async () => {
                  setIsBusy(true);
                  try {
                    await social.report({targetType: type, targetId: id, reason, details});
                    setResult({ok: true, text: 'Thank you, your report was saved.'});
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
      ) : (
        <Section title="How to report">
          <List>
            <ListItem itemKey="how" label="Open a song, playlist or profile and press “Report”." description="Block a profile from its page to hide its songs and stop it from following you." />
          </List>
        </Section>
      )}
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
    </Page>
  );
}
