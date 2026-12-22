import { Heading } from '@reactive/silk-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { MOODS, type Mood } from '../ai/contract';
import { brandColor } from '../brand/brand';
import { goBack } from '../navigation/goBack';
import { StoredPhoto } from '../photos/StoredPhoto';
import { BrushButton } from '../ui/BrushButton';
import { Icon } from '../ui/Icon';
import { Notice } from '../ui/Notice';
import { Print } from '../ui/Print';
import { PrintChoice } from '../ui/PrintChoice';
import { Screen } from '../ui/Screen';
import { Tag } from '../ui/Tag';
import { type LookOutfits, type LookPicture, useLookRequest } from './lookRequest';
import { retryLook, retryOutfits, saveLook } from './looks';

const moodNames: Record<Mood, string> = {
  safe: 'Safe',
  bolder: 'Bolder',
  adventurous: 'Adventurous',
};

/** Degrees each small print is turned. */
const choiceTilts: Record<Mood, number> = { safe: -3, bolder: 2, adventurous: -1.5 };

/** One request's three looks, filling in as they arrive: one large, all three small under it. */
export function PickScreen() {
  const { request: requestId } = useLocalSearchParams<{ request?: string }>();
  const request = useLookRequest(requestId);
  const [mood, setMood] = useState<Mood>('safe');
  if (!request) return <Redirect href="/" />;

  const { id, outfits } = request;
  const picture = pictureOf(outfits, mood);
  const choose = () => {
    saveLook(id, mood);
    router.replace({ pathname: '/saved', params: { request: id } });
  };
  return (
    <Screen
      title="Pick your look"
      onBack={goBack}
      footer={
        <BrushButton
          label="Choose this one"
          onPress={choose}
          disabled={picture.status !== 'ready'}
        />
      }
    >
      {outfits.status === 'failed' ? (
        <NoOutfits onRetry={() => retryOutfits(id)} />
      ) : (
        <>
          <View style={styles.large}>
            <Print size="large" tape tilt={-1.5} label={moodNames[mood]}>
              <LargePicture
                picture={picture}
                name={moodNames[mood]}
                onRetry={() => retryLook(id, mood)}
              />
            </Print>
          </View>
          <View role="radiogroup" aria-label="Looks" style={styles.choices}>
            {MOODS.map((choice) => (
              <Choice
                key={choice}
                mood={choice}
                picture={pictureOf(outfits, choice)}
                selected={choice === mood}
                onSelect={() => setMood(choice)}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

/** A look is developing from the moment the person asks, before its outfit is chosen. */
function pictureOf(outfits: LookOutfits, mood: Mood): LookPicture {
  switch (outfits.status) {
    case 'choosing':
      return { status: 'developing' };
    case 'failed':
      return { status: 'failed' };
    case 'chosen':
      return outfits.looks[mood].picture;
  }
}

function NoOutfits({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <View style={styles.noOutfits}>
      <Notice>We couldn’t put your looks together.</Notice>
      <Tag label="Try again" onPress={onRetry} />
    </View>
  );
}

function LargePicture({
  picture,
  name,
  onRetry,
}: {
  readonly picture: LookPicture;
  readonly name: string;
  readonly onRetry: () => void;
}) {
  switch (picture.status) {
    case 'ready':
      return (
        <StoredPhoto
          id={picture.photoId}
          style={styles.photo}
          accessibilityLabel={`${name} look`}
        />
      );
    case 'developing':
      return (
        <EmptyFrame>
          <Heading level="2" style={styles.onPrint}>
            Developing
          </Heading>
        </EmptyFrame>
      );
    case 'failed':
      return (
        <EmptyFrame>
          <Tag
            label="Try again"
            accessibilityLabel={`Try the ${name} look again`}
            tone="white"
            onPress={onRetry}
          />
        </EmptyFrame>
      );
  }
}

/** A small print that makes its look the large one. */
function Choice({
  mood,
  picture,
  selected,
  onSelect,
}: {
  readonly mood: Mood;
  readonly picture: LookPicture;
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const name = moodNames[mood];
  return (
    <View style={styles.choice}>
      <PrintChoice
        label={name}
        // Otherwise only the picture says that a look is developing or failed.
        accessibilityLabel={picture.status === 'ready' ? name : `${name}, ${picture.status}`}
        selected={selected}
        onPress={onSelect}
        tilt={choiceTilts[mood]}
      >
        <SmallPicture picture={picture} name={name} />
      </PrintChoice>
    </View>
  );
}

/** What a small print shows. "Try again" is only on the large print, where a tag fits. */
function SmallPicture({ picture, name }: { readonly picture: LookPicture; readonly name: string }) {
  switch (picture.status) {
    case 'ready':
      return <StoredPhoto id={picture.photoId} style={styles.photo} accessibilityLabel={name} />;
    case 'developing':
      return null;
    case 'failed':
      return (
        <EmptyFrame>
          <Icon name="warning" size={28} color="onPaper" />
        </EmptyFrame>
      );
  }
}

function EmptyFrame({ children }: { readonly children: ReactNode }) {
  return <View style={styles.emptyFrame}>{children}</View>;
}

const styles = StyleSheet.create({
  large: { width: 249, alignSelf: 'center' },
  photo: { flex: 1 },
  emptyFrame: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // Prints stay light in the dark.
  onPrint: { color: brandColor('light', 'onPaper') },
  choices: { flexDirection: 'row', gap: 11, marginTop: 6, marginHorizontal: 8 },
  choice: { flex: 1 },
  noOutfits: { alignItems: 'center', gap: 18, paddingTop: 40 },
});
