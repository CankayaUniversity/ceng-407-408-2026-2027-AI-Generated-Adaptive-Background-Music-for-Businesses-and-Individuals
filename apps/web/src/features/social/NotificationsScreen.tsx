'use client';

import {useEffect} from 'react';
import NextLink from 'next/link';
import {Badge} from '@astryxdesign/core/Badge';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {social} from './api';
import {Section} from './lists';
import {Page} from './Page';
import {useSession} from './SessionProvider';
import {useResource} from './useResource';

const when = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});

export function NotificationsScreen() {
  const notices = useResource(social.notifications);
  const {reload} = useSession();
  const data = notices.data;

  // Opening the page reads everything; the list keeps showing what was new.
  useEffect(() => {
    if (data?.some(n => !n.isRead)) {
      social.readNotifications().then(reload);
    }
  }, [data, reload]);

  return (
    <Page title="Notifications" error={notices.error} isLoading={!data}>
      {data && (
        <Section title="Recent" isEmpty={data.length === 0} empty="Nothing yet.">
          <List hasDividers edge="flush">
            {data.map(n => (
              <ListItem
                key={n.id}
                itemKey={String(n.id)}
                label={
                  n.link ? (
                    <Link href={n.link} as={NextLink}>
                      {n.text}
                    </Link>
                  ) : (
                    n.text
                  )
                }
                description={when.format(new Date(n.createdAt))}
                endContent={n.isRead ? undefined : <Badge label="New" variant="info" />}
              />
            ))}
          </List>
        </Section>
      )}
    </Page>
  );
}
