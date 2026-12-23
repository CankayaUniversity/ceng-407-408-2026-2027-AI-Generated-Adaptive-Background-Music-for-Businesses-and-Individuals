'use client';

import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {social} from './api';
import {Section, SongList} from './lists';
import {Page} from './Page';
import {useResource} from './useResource';

const when = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});

export function HistoryScreen() {
  const history = useResource(social.history);
  const [isBusy, setIsBusy] = useState(false);
  const data = history.data;

  return (
    <Page
      title="Listening History"
      subtitle="The last 100 songs you played."
      error={history.error}
      isLoading={!data}
      actions={
        <Button
          label="Clear history"
          variant="ghost"
          isDisabled={!data?.length}
          isLoading={isBusy}
          onClick={async () => {
            setIsBusy(true);
            await social.clearHistory();
            history.reload();
            setIsBusy(false);
          }}
        />
      }>
      {data && (
        <Section title="Played" isEmpty={data.length === 0} empty="Nothing yet. Songs you play appear here.">
          <SongList
            songs={data.map(p => p.track)}
            note={(song, i) => `${song.owner.name} · ${when.format(new Date(data[i].playedAt))}`}
          />
        </Section>
      )}
    </Page>
  );
}
