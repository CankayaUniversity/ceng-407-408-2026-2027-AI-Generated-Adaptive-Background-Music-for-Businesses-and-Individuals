'use client';

import {useEffect, useRef} from 'react';
import {VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {usePlayer} from './PlayerProvider';

/** Lyrics that follow the song; a click on a line jumps there. */
export function LyricsView() {
  const {lyrics, position, seek} = usePlayer();
  const activeRef = useRef<HTMLDivElement>(null);
  const active = lyrics.findLastIndex(line => line.at <= position);

  useEffect(() => {
    activeRef.current?.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }, [active]);

  if (lyrics.length === 0) {
    return <Text color="secondary">Instrumental — this song has no lyrics.</Text>;
  }
  return (
    <VStack gap={3} paddingInline={1}>
      {lyrics.map((line, i) => (
        <VStack key={line.at} ref={i === active ? activeRef : undefined}>
          {/* A link without href is a button whose text can wrap in a narrow column. */}
          <Link aria-current={i === active ? 'true' : undefined} onClick={() => seek(line.at)}>
            <Text
              size="lg"
              weight={i === active ? 'bold' : 'normal'}
              color={i === active ? 'accent' : 'secondary'}>
              {line.text}
            </Text>
          </Link>
        </VStack>
      ))}
      <Text type="supporting">Sample lyrics. The sample audio has no vocals.</Text>
    </VStack>
  );
}
