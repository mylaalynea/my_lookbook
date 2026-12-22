import { Heading, Textarea } from '@reactive/silk-native';
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useState, useTransition } from 'react';
import { StyleSheet, View } from 'react-native';

import { captureNotice, type Captured, choosePhotos, takePhoto } from '../capture/capture';
import { useCloset } from '../closet/garment';
import { usePerson } from '../person/person';
import type { PhotoUri } from '../photos/photo';
import { BrushButton } from '../ui/BrushButton';
import { Figure } from '../ui/Figure';
import { Icon } from '../ui/Icon';
import { Notice } from '../ui/Notice';
import { MAX_SCRIPT_SCALE } from '../ui/parts/Handwriting';
import { useBrandColor } from '../ui/parts/useBrandColor';
import { Print } from '../ui/Print';
import { Screen } from '../ui/Screen';
import { Springy } from '../ui/Springy';
import { StitchedPaper } from '../ui/StitchedPaper';
import { Tag } from '../ui/Tag';
import { Wordmark } from '../ui/Wordmark';
import { askForLooks } from './looks';

const QUESTION = 'Tell me, or send a picture';

/** Home. Setup starts here too: it leads to whatever is still missing. */
export function AskScreen() {
  const person = usePerson();
  const closet = useCloset();
  if (!person) return <Redirect href="/film" />;
  if (closet.length === 0) return <Redirect href="/clothes" />;
  return <AskForm />;
}

function AskForm() {
  const [words, setWords] = useState('');
  const [picture, setPicture] = useState<PhotoUri | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** While a picture is being added or the request saved, nothing else can be changed or opened. */
  const [busy, startWork] = useTransition();

  function addPicture(capture: () => Promise<Captured>) {
    // Taken down first, so that the same notice is read out again.
    setNotice(null);
    startWork(async () => {
      const captured = await capture();
      setNotice(captureNotice(captured));
      if (captured.status === 'taken' && captured.photos[0]) setPicture(captured.photos[0]);
    });
  }

  function ask() {
    setNotice(null);
    startWork(async () => {
      try {
        const request = await askForLooks({ words: words.trim(), picture });
        router.push({ pathname: '/looks', params: { request } });
        // This screen stays underneath, and the next ask starts empty.
        setWords('');
        setPicture(null);
      } catch (error) {
        console.error(error);
        setNotice("That couldn't be saved. Try again.");
      }
    });
  }

  return (
    <Screen
      footer={
        <BrushButton
          label="Show me 3 looks"
          onPress={ask}
          disabled={busy || (words.trim() === '' && picture === null)}
        />
      }
    >
      <Hero short={notice !== null} disabled={busy} />
      {notice !== null && (
        <View style={styles.notice}>
          <Notice>{notice}</Notice>
        </View>
      )}
      <StitchedPaper tape style={styles.card}>
        <Heading level="2" size="md" maxFontSizeMultiplier={MAX_SCRIPT_SCALE}>
          {QUESTION}
        </Heading>
        <View style={styles.idea}>
          <Textarea
            accessibilityLabel={QUESTION}
            placeholder="Rooftop dinner, a bit 70s"
            value={words}
            disabled={busy}
            onChangeText={setWords}
            // Return puts the keyboard away, which bares the main button.
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            style={styles.words}
          />
          {picture !== null && (
            <Picture uri={picture} disabled={busy} onRemove={() => setPicture(null)} />
          )}
        </View>
        <View style={styles.sources}>
          <Tag label="Camera" disabled={busy} onPress={() => addPicture(takePhoto)} />
          <Tag
            label="Photos"
            disabled={busy}
            tilt={2}
            onPress={() => addPicture(() => choosePhotos({ multiple: false }))}
          />
        </View>
      </StitchedPaper>
    </Screen>
  );
}

/** The sketch, with the question and the ways to the other two pages beside it. */
function Hero({ short, disabled }: { readonly short: boolean; readonly disabled: boolean }) {
  const color = useBrandColor();
  return (
    <View style={[styles.hero, short && styles.shortHero]}>
      <View style={styles.figure}>
        <Figure />
      </View>
      <View style={styles.wordmark}>
        <Wordmark width={126} />
      </View>
      <View style={styles.pages}>
        <Tag
          label="Lookbook"
          tone="white"
          disabled={disabled}
          tilt={-4}
          onPress={() => router.push('/lookbook')}
        />
        <Tag
          label="Closet"
          tone="white"
          disabled={disabled}
          tilt={3}
          onPress={() => router.push('/closet')}
        />
      </View>
      <Heading
        level="1"
        // It fills the space beside the sketch at its drawn size.
        maxFontSizeMultiplier={1}
        style={[styles.question, { color: color('headline') }]}
      >
        {'What\nare we\nwearing?'}
      </Heading>
    </View>
  );
}

function Picture({
  uri,
  disabled,
  onRemove,
}: {
  readonly uri: PhotoUri;
  readonly disabled: boolean;
  readonly onRemove: () => void;
}) {
  return (
    <View style={styles.picture}>
      <View style={styles.print}>
        <Print size="small" tilt={3}>
          <Image source={uri} style={styles.photo} accessible accessibilityLabel="Your picture" />
        </Print>
      </View>
      <Springy
        accessibilityLabel="Remove the picture"
        disabled={disabled}
        onPress={onRemove}
        style={styles.remove}
      >
        <Icon name="remove" size={18} color="accent" />
      </Springy>
    </View>
  );
}

const styles = StyleSheet.create({
  // As wide as the screen, past the page's sides. What is in it is placed as drawn, from the side it
  // sits closest to.
  hero: { height: 454, marginHorizontal: -18 },
  // Ends under the question, so that a notice covers only the sketch's foot.
  shortHero: { height: 372 },
  figure: { position: 'absolute', left: -38, top: -6 },
  wordmark: { position: 'absolute', right: 20, top: 6 },
  pages: { position: 'absolute', right: 14, top: 94, alignItems: 'flex-end', gap: 6 },
  question: { position: 'absolute', right: 4, top: 240, fontSize: 40, lineHeight: 40 },
  notice: { marginBottom: 18 },
  // As drawn, and taller where the screen is.
  card: { flexGrow: 1, minHeight: 222 },
  idea: { flexGrow: 1, flexDirection: 'row', gap: 8, paddingTop: 8 },
  words: {
    flex: 1,
    minHeight: 48,
    // No box: it is written on the card. Silk sets each side's padding, which `padding` alone wouldn't undo.
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    paddingRight: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    // The browser's ring around a focused box; its own style ignores the width.
    outlineStyle: 'solid',
    outlineWidth: 0,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 500,
  },
  // Beside the heading's foot and over the card's margin, so that the card stays its size.
  picture: { flexDirection: 'row', marginTop: -8, marginRight: -14 },
  print: { width: 68 },
  photo: { flex: 1 },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginLeft: -4 },
});
