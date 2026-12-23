'use client';

import type {ReactNode} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack, Layout, LayoutContent, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Spinner} from '@astryxdesign/core/Spinner';
import {Text} from '@astryxdesign/core/Text';

/** The frame every social page shares: heading, loading spinner and error message. */
export function Page({
  title,
  subtitle,
  actions,
  error,
  isLoading = false,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  error?: string | null;
  isLoading?: boolean;
  children?: ReactNode;
}) {
  return (
    <Layout
      height="fill"
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            <HStack gap={4} vAlign="start" wrap="wrap">
              <StackItem size="fill">
                <VStack gap={1}>
                  <Heading level={1}>{title}</Heading>
                  {subtitle && <Text color="secondary">{subtitle}</Text>}
                </VStack>
              </StackItem>
              {actions}
            </HStack>
            {error && <Banner status="error" title="Something went wrong" description={error} />}
            {isLoading && !error ? (
              <VStack hAlign="center">
                <Spinner size="lg" />
              </VStack>
            ) : (
              children
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
