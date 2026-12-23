'use client';

import {usePathname} from 'next/navigation';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {
  NavExploreIcon,
  NavGenerateIcon,
  NavHelpIcon,
  NavHistoryIcon,
  NavHomeIcon,
  NavLibraryIcon,
  NavMoodIcon,
  NavNotificationsIcon,
  NavSearchIcon,
  NavSettingsIcon,
} from './navIcons';
import {
  BellIcon,
  BookOpenIcon,
  ClockIcon,
  Cog6ToothIcon,
  GlobeAltIcon,
  HomeIcon,
  MagnifyingGlassIcon,
  MusicalNoteIcon,
  QuestionMarkCircleIcon,
  SparklesIcon,
} from '@heroicons/react/24/solid';
import {useSession} from '../features/social/SessionProvider';

const mainItems = [
  {label: 'Home', href: '/', icon: NavHomeIcon, selectedIcon: HomeIcon},
  {label: 'Search', href: '/search', icon: NavSearchIcon, selectedIcon: MagnifyingGlassIcon},
  {label: 'Explore', href: '/explore', icon: NavExploreIcon, selectedIcon: GlobeAltIcon},
  {label: 'Library', href: '/library', icon: NavLibraryIcon, selectedIcon: BookOpenIcon},
  {label: 'Listening History', href: '/history', icon: NavHistoryIcon, selectedIcon: ClockIcon},
  {label: 'Notifications', href: '/notifications', icon: NavNotificationsIcon, selectedIcon: BellIcon},
];

const createItems = [
  {label: 'Generate', href: '/generate', icon: NavGenerateIcon, selectedIcon: MusicalNoteIcon},
  {label: 'Mood Analysis', href: '/mood', icon: NavMoodIcon, selectedIcon: SparklesIcon},
];

const footerItems = [
  {label: 'Settings', href: '/settings', icon: NavSettingsIcon, selectedIcon: Cog6ToothIcon},
  {label: 'Help', href: '/help', icon: NavHelpIcon, selectedIcon: QuestionMarkCircleIcon},
];

export function AppNav() {
  // The static build adds a trailing slash to every page.
  const pathname = usePathname().replace(/(.)\/$/, '$1');
  const {me} = useSession();

  return (
    <SideNav
      header={
        <SideNavHeading
          heading="Moodtrack"
          headingHref="/"
          icon={<Icon icon={MusicalNoteIcon} color="accent" />}
        />
      }
      footer={
        <VStack gap={4}>
          {me && (
            <HStack gap={3} vAlign="center" padding={2}>
              <Avatar name={me.name} shape="rounded" tooltip={false} />
              <VStack gap={0}>
                <Link href={`/u?name=${me.username}`}>{me.name}</Link>
                <Text type="supporting">{me.kind === 'business' ? 'Business' : 'Personal'}</Text>
              </VStack>
            </HStack>
          )}
          <SideNavSection title="Account" isHeaderHidden>
            {footerItems.map(item => (
              <SideNavItem key={item.href} {...item} isSelected={pathname === item.href} />
            ))}
          </SideNavSection>
        </VStack>
      }>
      <SideNavSection title="Menu" isHeaderHidden>
        {mainItems.map(item => (
          <SideNavItem
            key={item.href}
            {...item}
            isSelected={pathname === item.href}
            endContent={
              item.href === '/notifications' && me?.unread ? <Badge label={me.unread} /> : undefined
            }
          />
        ))}
      </SideNavSection>
      <SideNavSection title="Create">
        {createItems.map(item => (
          <SideNavItem key={item.href} {...item} isSelected={pathname === item.href} />
        ))}
      </SideNavSection>
    </SideNav>
  );
}
