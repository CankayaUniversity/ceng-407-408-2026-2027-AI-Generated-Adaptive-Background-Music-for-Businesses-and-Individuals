'use client';

import type {ReactNode} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import {
  BuildingStorefrontIcon,
  HeartIcon,
  MapPinIcon,
  MicrophoneIcon,
  MusicalNoteIcon,
  PlayCircleIcon,
  QueueListIcon,
  RadioIcon,
  SpeakerWaveIcon,
  UserGroupIcon,
  UserPlusIcon,
} from '@heroicons/react/24/outline';
import type {Person} from './api';

/** The blue cover, the same on every profile. */
const coverStyle = {
  // Tall enough for two loose rows of icons.
  height: 'calc(var(--spacing-12) * 2.5)',
  position: 'relative',
  overflow: 'hidden',
  background:
    'linear-gradient(120deg, var(--color-data-blue-2) 0%, var(--color-data-blue-3) 55%, var(--color-data-blue-4) 100%)',
} as const;

// Music icons scattered over the cover: left %, top %, tilt in degrees, size, icon.
// The places are fixed, so the pattern does not jump around between visits.
const DECORATIONS = [
  [3, 14, -18, 'md', MusicalNoteIcon],
  [9, 62, 12, 'sm', PlayCircleIcon],
  [15, 24, 20, 'sm', RadioIcon],
  [22, 56, -10, 'lg', SpeakerWaveIcon],
  [28, 10, 8, 'sm', HeartIcon],
  [34, 44, -22, 'md', MicrophoneIcon],
  [40, 72, 16, 'sm', MusicalNoteIcon],
  [45, 18, -6, 'lg', MusicalNoteIcon],
  [52, 54, 24, 'sm', QueueListIcon],
  [58, 8, -14, 'sm', PlayCircleIcon],
  [63, 66, -20, 'md', RadioIcon],
  [69, 30, 14, 'md', MusicalNoteIcon],
  [75, 70, 6, 'sm', HeartIcon],
  [80, 12, -24, 'sm', MicrophoneIcon],
  [85, 46, 18, 'lg', SpeakerWaveIcon],
  [91, 16, 10, 'sm', MusicalNoteIcon],
  [94, 68, -12, 'sm', QueueListIcon],
] as const;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Pulls the avatar up over the cover. Its initials sit on a see-through fill, so it
 * gets an opaque ring behind it; without one the cover shows through the circle.
 */
const avatarRing = {
  marginTop: 'calc(-1 * var(--spacing-12))',
  position: 'relative',
  alignSelf: 'flex-start',
  background: 'var(--color-background-card)',
  borderRadius: 'var(--radius-full)',
} as const;

export type ProfileTab = 'songs' | 'playlists' | 'followers' | 'following';

/** Cover, avatar, name, about text and numbers at the top of a profile. */
export function ProfileHeader({
  person,
  songs,
  playlists,
  actions,
  onSelect,
}: {
  person: Person;
  songs: number;
  playlists: number;
  actions: ReactNode;
  /** Opens a tab when its number is clicked; without it the numbers only show. */
  onSelect?: (tab: ProfileTab) => void;
}) {
  const stats = [
    {tab: 'songs', label: songs === 1 ? 'Song' : 'Songs', value: songs, icon: MusicalNoteIcon},
    {
      tab: 'playlists',
      label: playlists === 1 ? 'Playlist' : 'Playlists',
      value: playlists,
      icon: QueueListIcon,
    },
    {
      tab: 'followers',
      label: person.followers === 1 ? 'Follower' : 'Followers',
      value: person.followers,
      icon: UserGroupIcon,
    },
    {tab: 'following', label: 'Following', value: person.following, icon: UserPlusIcon},
  ] as const;
  const isBusiness = person.kind === 'business';

  return (
    <Card padding={0} elevation="low">
      <VStack style={coverStyle} aria-hidden>
        {DECORATIONS.map(([left, top, tilt, size, icon]) => (
          <VStack
            key={`${left}-${top}`}
            style={{
              position: 'absolute',
              left: `${left}%`,
              top: `${top}%`,
              transform: `rotate(${tilt}deg)`,
              color: 'var(--color-background-card)',
              opacity: 0.4,
            }}>
            <Icon icon={icon} size={size} color="inherit" />
          </VStack>
        ))}
      </VStack>
      <VStack gap={4} paddingInline={6} paddingBlock={5}>
        {/* Avatar, then the name, then the buttons; on a narrow screen they stack. */}
        <HStack gap={4} vAlign="start" wrap="wrap">
          <VStack padding={1} style={avatarRing}>
            <Avatar name={person.name} size={128} tooltip={false} />
          </VStack>
          <StackItem size="fill">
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
          </StackItem>
          <HStack gap={2} wrap="wrap">
            {actions}
          </HStack>
        </HStack>

        {person.bio && <Text>{person.bio}</Text>}

        {person.genres.length > 0 && (
          <HStack gap={2} wrap="wrap">
            {person.genres.map(genre => (
              <Token key={genre} label={genre} color="blue" />
            ))}
          </HStack>
        )}

        {/* Four in a row, or two by two on a phone. */}
        <Grid columns={{minWidth: 130, max: 4}} gap={3}>
          {stats.map(stat => {
            const body = (
              <HStack gap={2} vAlign="center" hAlign="center">
                <Icon icon={stat.icon} color="accent" />
                <Heading level={3}>{stat.value}</Heading>
                <Text type="supporting">{stat.label}</Text>
              </HStack>
            );
            return onSelect ? (
              <ClickableCard
                key={stat.tab}
                label={`Show ${stat.label.toLowerCase()}: ${stat.value}`}
                variant="muted"
                padding={3}
                onClick={() => onSelect(stat.tab)}>
                {body}
              </ClickableCard>
            ) : (
              <Card key={stat.tab} variant="muted" padding={3}>
                {body}
              </Card>
            );
          })}
        </Grid>
      </VStack>
    </Card>
  );
}
