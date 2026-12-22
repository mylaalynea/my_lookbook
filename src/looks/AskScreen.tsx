import { Heading, Textarea } from '@reactive/silk-native';
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useEffect, useState, useTransition } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

import { captureNotice, type Captured, choosePhotos, takePhoto } from '../capture/capture';
import { discard } from '../capture/discard';
import { useCloset } from '../closet/garment';
import { usePerson } from '../person/person';
import type { PhotoUri } from '../photos/photo';
import { BrushButton } from '../ui/BrushButton';
import { BrushDab } from '../ui/BrushDab';
import { Figure } from '../ui/Figure';
import { Notice } from '../ui/Notice';
import { MAX_SCRIPT_SCALE } from '../ui/parts/Handwriting';
import { useBrandColor } from '../ui/parts/useBrandColor';
import { Print } from '../ui/Print';
import { Screen } from '../ui/Screen';
import { StitchedPaper } from '../ui/StitchedPaper';
import { Tag } from '../ui/Tag';
import { Wordmark } from '../ui/Wordmark';
import { type LookRequest, useUnchosenRequest } from './lookRequest';
import { askForLooks } from './looks';
import { UnchosenPrints, UnchosenTag } from './UnchosenLooks';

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
  const typing = useKeyboardOpen();
  const newest = useUnchosenRequest();
  const unchosen = typing ? undefined : newest;

  /** The one shown is a temporary picture: it goes once it is sent, replaced or removed. */
  function replacePicture(next: PhotoUri | null) {
    if (picture !== null) discard(picture);
    setPicture(next);
  }

  function addPicture(capture: () => Promise<Captured>) {
    // Taken down first, so that the same notice is read out again.
    setNotice(null);
    startWork(async () => {
      const captured = await capture();
      setNotice(captureNotice(captured));
      if (captured.status === 'taken' && captured.photos[0]) replacePicture(captured.photos[0]);
    });
  }

  function ask() {
    // The button can be reached while typing, and the keyboard would stay up over the next page.
    Keyboard.dismiss();
    setNotice(null);
    startWork(async () => {
      try {
        const request = await askForLooks({ words: words.trim(), picture });
        router.push({ pathname: '/looks', params: { request } });
        // This screen stays underneath, and the next ask starts empty.
        setWords('');
        replacePicture(null);
      } catch (error) {
        console.error(error);
        setNotice("That couldn't be saved. Try again.");
      }
    });
  }

  return (
    <Screen
      shortWash={typing}
      footer={
        <BrushButton
          label="Show me 3 looks"
          onPress={ask}
          disabled={busy || (words.trim() === '' && picture === null)}
        />
      }
    >
      <Hero typing={typing} short={notice !== null} disabled={busy} unchosen={unchosen} />
      {notice !== null && (
        <View style={[styles.notice, unchosen && styles.roomForTag]}>
          <Notice>{notice}</Notice>
        </View>
      )}
      <StitchedPaper tape={!typing} style={styles.card}>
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
            // Return is drawn as a done key: it puts the keyboard away.
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            style={styles.words}
          />
          {picture !== null && (
            <Picture uri={picture} disabled={busy} onRemove={() => replacePicture(null)} />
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
        {unchosen && (
          <View style={styles.unchosenTag}>
            <UnchosenTag request={unchosen} disabled={busy} />
          </View>
        )}
      </StitchedPaper>
    </Screen>
  );
}

/**
 * The sketch, with the question and the ways to the other two pages beside it, and the looks still to
 * choose from under them. While typing it is
 * small and leaves those ways out, so that the card and the main button fit above the keyboard. The
 * sketch and question stay mounted through that, so iOS moves them along with the keyboard.
 */
function Hero({
  typing,
  short,
  disabled,
  unchosen,
}: {
  readonly typing: boolean;
  /** Leaves out what is under the question. */
  readonly short: boolean;
  readonly disabled: boolean;
  readonly unchosen: LookRequest | undefined;
}) {
  const color = useBrandColor();
  return (
    <View style={[styles.hero, short && styles.shortHero, typing && styles.typingHero]}>
      <View style={[styles.figure, typing && styles.typingFigure]}>
        <Figure width={typing ? 200 : undefined} />
      </View>
      {!typing && (
        <>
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
          {unchosen && !short && (
            <View style={styles.unchosenPrints}>
              <UnchosenPrints request={unchosen} disabled={disabled} />
            </View>
          )}
        </>
      )}
      <Heading
        level="1"
        // It fills the space beside the sketch at its drawn size.
        maxFontSizeMultiplier={1}
        style={[styles.question, typing && styles.typingQuestion, { color: color('headline') }]}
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
        <Print size="small" tape tilt={4}>
          <Image source={uri} style={styles.photo} accessible accessibilityLabel="Your picture" />
        </Print>
      </View>
      <BrushDab
        icon="remove"
        accessibilityLabel="Remove the picture"
        disabled={disabled}
        onPress={onRemove}
        style={styles.remove}
      />
    </View>
  );
}

/** Never on web, which doesn't tell: there the screen stays as it is. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // These come before the keyboard moves, so the screen moves along with it.
    const listeners = [
      Keyboard.addListener('keyboardWillShow', () => setOpen(true)),
      Keyboard.addListener('keyboardWillHide', () => setOpen(false)),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
  return open;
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
  typingHero: { height: 140 },
  typingFigure: { left: 8, top: -16 },
  typingQuestion: { right: 44, top: 6, fontSize: 38, lineHeight: 38 },
  // Go on behind the card, which is drawn after them.
  unchosenPrints: { position: 'absolute', right: 9, top: 370 },
  notice: { marginBottom: 18 },
  roomForTag: { marginBottom: 46 },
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
  // Reaches over what is around it, so that the card stays its size.
  picture: { marginTop: -4, marginRight: -4, marginBottom: -9 },
  print: { width: 72 },
  photo: { flex: 1 },
  // Over the print's corner.
  remove: { position: 'absolute', top: -24, right: -24 },
  // Across the foot of the prints and the card's top edge.
  unchosenTag: { position: 'absolute', right: -7, top: -36 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginLeft: -4 },
});
