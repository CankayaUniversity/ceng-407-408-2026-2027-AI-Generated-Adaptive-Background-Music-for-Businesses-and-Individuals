'use client';

import {DropdownMenu} from '@astryxdesign/core/DropdownMenu';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, StackItem} from '@astryxdesign/core/Layout';
import {Slider} from '@astryxdesign/core/Slider';
import {Text} from '@astryxdesign/core/Text';
import {
  ArrowPathRoundedSquareIcon,
  ArrowsRightLeftIcon,
  BackwardIcon,
  CheckIcon,
  ForwardIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';
import {PauseIcon, PlayIcon} from '@heroicons/react/24/solid';
import {FavoriteIcon} from './FavoriteIcon';
import {usePlayer} from './PlayerProvider';
import {formatDuration, type Track} from './types';
import {volumeIcon} from './VolumeIcon';

/** Shuffle, previous, play, next and repeat. */
export function TransportControls({track, size = 'md'}: {track: Track; size?: 'md' | 'lg'}) {
  const player = usePlayer();
  const isPlaying = player.isPlaying && player.current?.id === track.id;
  const repeatLabel = {
    off: 'Repeat is off: repeat the list',
    all: 'Repeating the list: repeat this song',
    one: 'Repeating this song: turn repeat off',
  }[player.repeat];
  return (
    <HStack gap={2} vAlign="center" hAlign="center">
      <IconButton
        label={player.isShuffle ? 'Turn shuffle off' : 'Shuffle'}
        tooltip={player.isShuffle ? 'Turn shuffle off' : 'Shuffle'}
        variant={player.isShuffle ? 'secondary' : 'ghost'}
        size={size}
        icon={<Icon icon={ArrowsRightLeftIcon} color={player.isShuffle ? 'accent' : undefined} />}
        onClick={() => player.setIsShuffle(!player.isShuffle)}
      />
      <IconButton
        label="Previous track"
        variant="ghost"
        size={size}
        icon={<Icon icon={BackwardIcon} />}
        onClick={player.previous}
      />
      <IconButton
        label={isPlaying ? 'Pause' : 'Play'}
        variant="primary"
        size={size}
        icon={<Icon icon={isPlaying ? PauseIcon : PlayIcon} />}
        onClick={() => player.toggle(track)}
      />
      <IconButton
        label="Next track"
        variant="ghost"
        size={size}
        icon={<Icon icon={ForwardIcon} />}
        onClick={player.next}
      />
      <HStack gap={0.5} vAlign="center">
        <IconButton
          label={repeatLabel}
          tooltip={repeatLabel}
          variant={player.repeat === 'off' ? 'ghost' : 'secondary'}
          size={size}
          icon={
            <Icon
              icon={ArrowPathRoundedSquareIcon}
              color={player.repeat === 'off' ? undefined : 'accent'}
            />
          }
          onClick={player.cycleRepeat}
        />
        {player.repeat === 'one' && (
          <Text type="supporting" color="accent" weight="bold">
            1
          </Text>
        )}
      </HStack>
    </HStack>
  );
}

/** The position slider between the two times. */
export function SeekBar({track}: {track: Track}) {
  const player = usePlayer();
  const isCurrent = player.current?.id === track.id;
  const position = isCurrent ? player.position : 0;
  const duration = isCurrent ? player.duration : track.durationSec;
  const max = Math.max(1, Math.floor(duration));
  return (
    <HStack gap={2} vAlign="center" width="100%">
      <Text type="supporting" hasTabularNumbers>
        {formatDuration(position)}
      </Text>
      {/* Without a minimum of 0 the slider pushes the end time out of a narrow screen. */}
      <StackItem size="fill" style={{minWidth: 0}}>
        <Slider
          label="Track position"
          isLabelHidden
          min={0}
          max={max}
          value={Math.min(Math.floor(position), max)}
          isDisabled={!isCurrent}
          onChange={(v: number) => player.seek(v)}
          formatValue={formatDuration}
          valueDisplay="none"
        />
      </StackItem>
      <Text type="supporting" hasTabularNumbers>
        {formatDuration(duration)}
      </Text>
    </HStack>
  );
}

export function VolumeControl({width = 160}: {width?: number}) {
  const {volume, setVolume, toggleMute} = usePlayer();
  return (
    <HStack gap={1} vAlign="center" width={width}>
      <IconButton
        label={volume === 0 ? 'Unmute' : 'Mute'}
        variant="ghost"
        size="sm"
        icon={<Icon icon={volumeIcon(volume)} />}
        onClick={toggleMute}
      />
      <StackItem size="fill">
        <Slider
          label="Volume"
          isLabelHidden
          min={0}
          max={100}
          value={volume}
          onChange={(v: number) => setVolume(v)}
          formatValue={v => `${v}%`}
        />
      </StackItem>
    </HStack>
  );
}

export function LikeButton({track}: {track: Track}) {
  const player = usePlayer();
  const isLiked = player.current?.id === track.id ? player.isLiked : !!player.likes[track.id];
  return (
    <IconButton
      label={isLiked ? `Remove ${track.title} from likes` : `Like ${track.title}`}
      variant="ghost"
      icon={<FavoriteIcon isFavorite={isLiked} />}
      // A refused like is put back by the player, so there is nothing more to do here.
      onClick={() => player.setLike(track.id, !isLiked).catch(() => {})}
    />
  );
}

const SLEEP_MINUTES = [5, 15, 30, 45, 60];
const CROSSFADE_SECONDS = [0, 3, 6, 12];

const check = (on: boolean) => (on ? <Icon icon={CheckIcon} size="sm" /> : undefined);

/** Sleep timer and crossfade. */
export function PlaybackMenu() {
  const {sleep, sleepLeft, setSleepTimer, crossfade, setCrossfade} = usePlayer();
  return (
    <HStack gap={1} vAlign="center">
      {sleep && (
        <Text type="supporting" color="accent" hasTabularNumbers>
          {sleep.type === 'time' ? formatDuration(sleepLeft) : 'End of song'}
        </Text>
      )}
      <DropdownMenu
        hasChevron={false}
        placement="above"
        alignment="end"
        menuWidth={220}
        menuMaxHeight={480}
        button={{
          label: 'Sleep timer and crossfade',
          icon: <Icon icon={MoonIcon} color={sleep ? 'accent' : undefined} />,
          isIconOnly: true,
          variant: 'ghost',
        }}
        items={[
          {
            type: 'section',
            title: 'Sleep timer',
            items: [
              ...SLEEP_MINUTES.map(min => ({
                label: `${min} minutes`,
                onClick: () => setSleepTimer(min),
              })),
              {
                label: 'End of this song',
                endContent: check(sleep?.type === 'track'),
                onClick: () => setSleepTimer('track'),
              },
              {label: 'Off', endContent: check(!sleep), onClick: () => setSleepTimer(null)},
            ],
          },
          {
            type: 'section',
            title: 'Crossfade',
            items: CROSSFADE_SECONDS.map(sec => ({
              label: sec === 0 ? 'No crossfade' : `${sec} seconds`,
              endContent: check(crossfade === sec),
              onClick: () => setCrossfade(sec),
            })),
          },
        ]}
      />
    </HStack>
  );
}
