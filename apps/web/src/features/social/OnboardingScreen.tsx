'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, Layout, LayoutContent, VStack} from '@astryxdesign/core/Layout';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SelectableCard} from '@astryxdesign/core/SelectableCard';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {BuildingStorefrontIcon, UserIcon} from '@heroicons/react/24/outline';
import {VenueOnboardingWizard} from '../venue/VenueOnboardingWizard';
import {emptyProfile, GENRES, venueTypeLabel} from '../venue/options';
import type {VenueProfile} from '../venue/types';
import {message, social, type AccountKind, type ProfileInput} from './api';
import {ChoiceGrid} from './ChoiceGrid';
import {useSession} from './SessionProvider';
import {useResource} from './useResource';

const MOODS = ['Calm', 'Happy', 'Focused', 'Energetic', 'Nostalgic', 'Cozy'];
const WHEN = ['Morning', 'Working', 'Cooking', 'Exercise', 'Evening', 'With friends'];
const USERNAME = /^[a-z0-9_]{3,20}$/;

/** A username suggested from the name: "Karya Altundal" -> "karya_altundal". */
function suggestUsername(name: string) {
  return name
    .toLocaleLowerCase('tr')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);
}

/** First visit: business or person, then either the venue wizard or a few taste questions. */
export function OnboardingScreen() {
  const {me, status, error: sessionError, setMe} = useSession();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<AccountKind | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState<string | null>(null);
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [genres, setGenres] = useState<string[]>([]);
  const [moods, setMoods] = useState<string[]>([]);
  const [when, setWhen] = useState<string[]>([]);
  const [follow, setFollow] = useState<string[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isVenueSetup, setIsVenueSetup] = useState(false);
  const suggestions = useResource(social.suggestions);

  const handle = username ?? suggestUsername(name);
  const isBusiness = kind === 'business';
  const steps = isBusiness ? 2 : 4;

  const create = async () => {
    setError(null);
    setIsBusy(true);
    const input: ProfileInput = {
      name: name.trim(),
      username: handle,
      bio: bio.trim(),
      city: city.trim(),
      venueType: '',
      genres,
      moods: [...moods, ...when],
    };
    try {
      const account = await social.onboard({...input, kind: kind ?? 'person', follow});
      if (isBusiness) {
        setIsVenueSetup(true);
        setMe(account);
      } else {
        setMe(account);
        router.replace('/');
      }
    } catch (e) {
      setError(message(e));
      // A taken username is fixed on the second step.
      setStep(1);
    } finally {
      setIsBusy(false);
    }
  };

  const finishVenue = async (profile: VenueProfile) => {
    const account = await social.editMe({
      name: me?.name ?? name,
      username: me?.username ?? handle,
      bio: profile.identity?.summary.slice(0, 300) ?? '',
      city: me?.city ?? city,
      venueType: venueTypeLabel(profile.type),
      genres: profile.likedGenres.slice(0, 12),
      moods: profile.atmosphere,
    });
    setMe(account);
    router.replace('/');
  };

  if (isVenueSetup) {
    return (
      <VenueOnboardingWizard
        initial={{...emptyProfile(), name: name.trim()}}
        onSaved={finishVenue}
      />
    );
  }

  if (me) {
    return (
      <Layout
        height="fill"
        content={
          <LayoutContent padding={6}>
            <VStack gap={4} hAlign="center">
              <Heading level={1}>You are all set, {me.name}</Heading>
              <Button label="Go to Home" variant="primary" onClick={() => router.replace('/')} />
            </VStack>
          </LayoutContent>
        }
      />
    );
  }

  const canContinue =
    step === 0 ? kind !== null : step === 1 ? name.trim() !== '' && USERNAME.test(handle) : true;
  const isLast = step === steps - 1;

  return (
    <Layout
      height="fill"
      contentWidth={720}
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            <VStack gap={2}>
              <Heading level={1}>Welcome to Moodtrack</Heading>
              <Text color="secondary">Music that fits the mood of your room. A few questions first.</Text>
              {kind && (
                <ProgressBar label={`Step ${step + 1} of ${steps}`} isLabelHidden value={step + 1} max={steps} />
              )}
            </VStack>

            {status === 'offline' && sessionError && (
              <Banner status="error" title="Cannot reach the server" description={sessionError} />
            )}
            {error && <Banner status="error" title="Could not create the account" description={error} />}

            {step === 0 && (
              <Grid columns={{minWidth: 260, max: 2, repeat: 'fit'}} gap={4}>
                <SelectableCard
                  label="I have a business"
                  isSelected={kind === 'business'}
                  onChange={() => setKind('business')}
                  padding={6}>
                  <VStack gap={2}>
                    <Icon icon={BuildingStorefrontIcon} size="lg" color="accent" />
                    <Heading level={3}>I have a business</Heading>
                    <Text color="secondary">A café, restaurant, shop, office or gym.</Text>
                  </VStack>
                </SelectableCard>
                <SelectableCard
                  label="Just for me"
                  isSelected={kind === 'person'}
                  onChange={() => setKind('person')}
                  padding={6}>
                  <VStack gap={2}>
                    <Icon icon={UserIcon} size="lg" color="accent" />
                    <Heading level={3}>Just for me</Heading>
                    <Text color="secondary">Music for home, work or a moment.</Text>
                  </VStack>
                </SelectableCard>
              </Grid>
            )}

            {step === 1 && (
              <Card padding={6}>
                <VStack gap={4}>
                  <TextInput
                    label={isBusiness ? 'Venue name' : 'Your name'}
                    value={name}
                    onChange={setName}
                  />
                  <TextInput
                    label="Username"
                    description="3 to 20 characters: small letters, numbers and _"
                    value={handle}
                    onChange={setUsername}
                    status={
                      handle && !USERNAME.test(handle)
                        ? {type: 'error', message: 'This username is not valid yet'}
                        : undefined
                    }
                  />
                  <TextInput label="City" isOptional value={city} onChange={setCity} />
                  {!isBusiness && (
                    <TextArea label="About you" isOptional rows={3} maxLength={300} value={bio} onChange={setBio} />
                  )}
                </VStack>
              </Card>
            )}

            {step === 2 && (
              <VStack gap={5}>
                <ChoiceGrid title="Music you like" options={GENRES} selected={genres} onChange={setGenres} />
                <ChoiceGrid title="Moods you often want" options={MOODS} selected={moods} onChange={setMoods} />
                <ChoiceGrid title="When do you listen?" options={WHEN} selected={when} onChange={setWhen} />
              </VStack>
            )}

            {step === 3 && (
              <VStack gap={3}>
                <Heading level={3}>Follow a few profiles</Heading>
                <Text type="supporting">Optional. These are sample accounts.</Text>
                <Grid columns={{minWidth: 260, max: 2, repeat: 'fill'}} gap={3}>
                  {(suggestions.data ?? []).map(s => (
                    <SelectableCard
                      key={s.username}
                      label={`Follow ${s.name}`}
                      isSelected={follow.includes(s.username)}
                      onChange={on =>
                        setFollow(list =>
                          on ? [...list, s.username] : list.filter(u => u !== s.username),
                        )
                      }>
                      <VStack gap={1}>
                        <Text weight="semibold">{s.name}</Text>
                        <Text type="supporting">{s.bio}</Text>
                      </VStack>
                    </SelectableCard>
                  ))}
                </Grid>
              </VStack>
            )}

            <HStack hAlign="between" gap={3}>
              <Button
                label="Back"
                variant="ghost"
                isDisabled={step === 0}
                onClick={() => setStep(s => s - 1)}
              />
              <Button
                label={isLast ? (isBusiness ? 'Set up my venue' : 'Finish') : 'Continue'}
                variant="primary"
                isDisabled={!canContinue}
                isLoading={isBusy}
                onClick={() => (isLast ? create() : setStep(s => s + 1))}
              />
            </HStack>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
