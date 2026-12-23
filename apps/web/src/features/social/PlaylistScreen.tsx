'use client';

import {useState} from 'react';
import NextLink from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {Button} from '@astryxdesign/core/Button';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack} from '@astryxdesign/core/Layout';
import {PlayIcon} from '@heroicons/react/24/solid';
import {usePlayer} from '../player/PlayerProvider';
import {social, toTrack} from './api';
import {Section, SongList} from './lists';
import {Page} from './Page';
import {PlaylistForm} from './PlaylistForm';
import {useResource} from './useResource';

export function PlaylistScreen() {
  const id = useSearchParams().get('id') ?? '';
  const page = useResource(() => social.playlist(id), id);
  const player = usePlayer();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const playlist = page.data;

  if (!playlist) {
    return <Page title="Playlist" error={page.error} isLoading />;
  }
  const queue = playlist.tracks.map(toTrack);

  return (
    <Page
      title={playlist.title}
      subtitle={`${playlist.description ? `${playlist.description} · ` : ''}${playlist.owner.name} · ${queue.length} songs${playlist.isPublic ? '' : ' · private'}`}
      actions={
        <HStack gap={2} wrap="wrap">
          <Button
            label="Play all"
            variant="primary"
            icon={<Icon icon={PlayIcon} />}
            isDisabled={queue.length === 0}
            onClick={() => player.play(queue[0], queue)}
          />
          {playlist.isMine ? (
            <>
              <Button label="Edit" variant="secondary" onClick={() => setIsEditing(e => !e)} />
              <Button label="Delete" variant="ghost" onClick={() => setIsDeleting(true)} />
            </>
          ) : (
            <Button label="Report" variant="ghost" href={`/report?type=playlist&id=${playlist.id}&title=${encodeURIComponent(playlist.title)}`} as={NextLink} />
          )}
        </HStack>
      }>
      {isEditing && (
        <Section title="Edit playlist">
          <PlaylistForm
            initial={playlist}
            submitLabel="Save"
            onCancel={() => setIsEditing(false)}
            onSubmit={async values => {
              await social.editPlaylist(playlist.id, values);
              setIsEditing(false);
              page.reload();
            }}
          />
        </Section>
      )}
      <Section title="Songs" isEmpty={queue.length === 0} empty="Open a song and press “Add to …” to put it here.">
        <SongList
          songs={playlist.tracks}
          extra={
            playlist.isMine
              ? song => (
                  <Button
                    label="Remove"
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await social.setInPlaylist(playlist.id, song.id, false);
                      page.reload();
                    }}
                  />
                )
              : undefined
          }
        />
      </Section>
      <AlertDialog
        isOpen={isDeleting}
        onOpenChange={setIsDeleting}
        title="Delete this playlist?"
        description="The songs stay; only the list is removed."
        actionLabel="Delete"
        actionVariant="destructive"
        onAction={async () => {
          await social.deletePlaylist(playlist.id);
          router.replace('/library');
        }}
      />
    </Page>
  );
}
