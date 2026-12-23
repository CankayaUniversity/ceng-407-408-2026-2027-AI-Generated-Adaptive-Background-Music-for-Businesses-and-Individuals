'use client';

import type {ReactNode} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import {BuildingStorefrontIcon, MapPinIcon, MusicalNoteIcon} from '@heroicons/react/24/outline';
import type {Person} from './api';

const PALETTES = ['blue', 'purple', 'teal', 'pink', 'orange', 'shamrock'] as const;

/** Each profile keeps its own cover colour, picked from its username. */
function coverStyle(username: string) {
  const sum = [...username].reduce((total, c) => total + c.charCodeAt(0), 0);
  const palette = PALETTES[sum % PALETTES.length];
  const tone = (step: 1 | 2 | 3) => `var(--color-data-${palette}-${step})`;
  return {background: `linear-gradient(120deg, ${tone(1)} 0%, ${tone(2)} 55%, ${tone(3)} 100%)`};
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Pulls the avatar up so that half of it sits on the cover. */
const overlap = {marginTop: 'calc(-1 * var(--spacing-12))'};

/** Cover, avatar, name, about text and numbers at the top of a profile. */
export function ProfileHeader({
  person,
  songs,
  playlists,
  actions,
}: {
  person: Person;
  songs: number;
  playlists: number;
  actions: ReactNode;
}) {
  const stats = [
    {label: songs === 1 ? 'Song' : 'Songs', value: songs},
    {label: playlists === 1 ? 'Playlist' : 'Playlists', value: playlists},
    {label: person.followers === 1 ? 'Follower' : 'Followers', value: person.followers},
    {label: 'Following', value: person.following},
  ];
  const isBusiness = person.kind === 'business';

  return (
    <Card padding={0} elevation="low">
      <VStack paddingBlock={10} style={coverStyle(person.username)} aria-hidden />
      <VStack gap={4} paddingInline={6} paddingBlock={5}>
        <HStack gap={4} vAlign="end" hAlign="between" wrap="wrap">
          <VStack style={overlap}>
            <Avatar name={person.name} size={128} tooltip={false} />
          </VStack>
          <HStack gap={2} wrap="wrap">
            {actions}
          </HStack>
        </HStack>

        <VStack gap={1}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Heading level={1}>{person.name}</Heading>
            {person.isSample && <Badge variant="neutral" label="Sample" />}
          </HStack>
          <HStack gap={4} vAlign="center" wrap="wrap">
            <Text color="secondary">@{person.username}</Text>
            <HStack gap={1} vAlign="center">
              <Icon
                icon={isBusiness ? BuildingStorefrontIcon : MusicalNoteIcon}
                size="sm"
                color="secondary"
              />
              <Text color="secondary">
                {isBusiness ? capitalize(person.venueType) || 'Business' : 'Listener'}
              </Text>
            </HStack>
            {person.city && (
              <HStack gap={1} vAlign="center">
                <Icon icon={MapPinIcon} size="sm" color="secondary" />
                <Text color="secondary">{person.city}</Text>
              </HStack>
            )}
          </HStack>
        </VStack>

        {person.bio && <Text type="large">{person.bio}</Text>}

        {person.genres.length > 0 && (
          <HStack gap={2} wrap="wrap">
            {person.genres.map(genre => (
              <Token key={genre} label={genre} color="blue" />
            ))}
          </HStack>
        )}

        <HStack gap={3} wrap="wrap">
          {stats.map(stat => (
            <StackItem key={stat.label} size="fill">
              <Card variant="muted" padding={3}>
                <VStack gap={0} hAlign="center">
                  <Heading level={2}>{stat.value}</Heading>
                  <Text type="supporting">{stat.label}</Text>
                </VStack>
              </Card>
            </StackItem>
          ))}
        </HStack>
      </VStack>
    </Card>
  );
}
