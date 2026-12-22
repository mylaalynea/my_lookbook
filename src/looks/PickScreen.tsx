import { Heading, Text } from '@reactive/silk-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MOODS, type Mood } from '../ai/contract';
import { spokenName, useCloset, useGarment } from '../closet/garment';
import { goBack } from '../navigation/goBack';
import { StoredPhoto } from '../photos/StoredPhoto';
import { BrushButton } from '../ui/BrushButton';
import { DevelopingPhoto } from '../ui/DevelopingPhoto';
import { Notice } from '../ui/Notice';
import { Handwriting, MAX_SCRIPT_SCALE } from '../ui/parts/Handwriting';
import { useBrandColor } from '../ui/parts/useBrandColor';
import { Print, printWidth } from '../ui/Print';
import { PrintChoice } from '../ui/PrintChoice';
import { Screen } from '../ui/Screen';
import { StitchedPaper } from '../ui/StitchedPaper';
import { Tag } from '../ui/Tag';
import { useScreenRoom } from '../ui/useScreenRoom';
import {
  type Look,
  type LookPicture,
  type LookRequest,
  picturesOf,
  useLookRequest,
} from './lookRequest';
import { askAgain, retryFailed, retryLook, saveLook } from './looks';
import { SmallLook } from './SmallLook';

const moodNames: Record<Mood, string> = {
  safe: 'Safe',
  bolder: 'Bolder',
  adventurous: 'Adventurous',
};

/** How far each small print's "Try again" is above the foot of its label. Level, one tag would cover the next. */
const retryBottoms: Record<Mood, number> = { safe: 78, bolder: 36, adventurous: 78 };

/** The small prints get smaller in a short window, as long as "Adventurous" fits under one. */
const LEAST_CHOICES_WIDTH = 320;

/** Degrees each small print is turned. */
const choiceTilts: Record<Mood, number> = { safe: -3, bolder: 2, adventurous: -1.5 };

/** The title, the row of small prints, and the space around the large one. */
const AROUND_LARGE = 280;

/** One request's three looks, filling in as they arrive: one large, all three small under it. */
export function PickScreen() {
  const { request: requestId } = useLocalSearchParams<{ request?: string }>();
  const request = useLookRequest(requestId);
  if (!request) return <Redirect href="/" />;
  // "3 new looks" brings another request to this same screen, which starts over with it.
  return <PickLook key={request.id} request={request} />;
}

function PickLook({ request: { id, outfits } }: { readonly request: LookRequest }) {
  const { content } = useScreenRoom();
  const maxHeight = content - AROUND_LARGE;
  const pictures = picturesOf(outfits);
  const ready = MOODS.filter((mood) => pictures[mood].status === 'ready');
  const developing = MOODS.filter((mood) => pictures[mood].status === 'developing').length;

  const [picked, setPicked] = useState<Mood | null>(null);
  // The first look to arrive is shown, and stays when one before it in the row arrives later.
  const shown = picked ?? ready[0] ?? null;
  if (shown !== picked) setPicked(shown);

  const waiting = shown === null && developing > 0;
  const noLooks = shown === null && developing === 0;

  const closet = new Set(useCloset().map((garment) => garment.id));
  /** A look with clothes that have left the closet can't be made any more, only replaced. */
  const canRetry = (mood: Mood) =>
    outfits.status !== 'chosen' ||
    outfits.looks[mood].outfit.garmentIds.every((garmentId) => closet.has(garmentId));

  /** How often in a row a tap couldn't be saved. */
  const [failedSaves, setFailedSaves] = useState(0);
  /** Every tap here writes to the device, which throws when that is full. */
  const save = (write: () => void) => {
    try {
      write();
      setFailedSaves(0);
    } catch (error) {
      console.error(error);
      setFailedSaves((count) => count + 1);
    }
  };

  const choose = (mood: Mood) =>
    save(() => {
      saveLook(id, mood);
      router.replace({ pathname: '/saved', params: { request: id } });
    });
  const [askedAgain, setAskedAgain] = useState(false);
  const newLooks = () =>
    save(() => {
      const request = askAgain(id);
      // The page changes a moment after the tap, and a second one would ask twice.
      setAskedAgain(true);
      router.replace({ pathname: '/looks', params: { request } });
    });
  return (
    <Screen
      title={titleFor({ ready: ready.length, developing })}
      onBack={goBack}
      footer={
        <>
          {failedSaves > 0 && (
            <View style={styles.notice}>
              {/* A new one each time, so that it is read out again. */}
              <Notice key={failedSaves}>{"That couldn't be saved. Try again."}</Notice>
            </View>
          )}
          {waiting ? (
            <WaitingNote />
          ) : (
            <BrushButton
              label="Choose this one"
              onPress={() => shown && choose(shown)}
              disabled={shown === null}
            />
          )}
        </>
      }
    >
      {noLooks ? (
        <NoLooks
          disabled={askedAgain}
          onRetry={MOODS.some(canRetry) ? () => save(() => retryFailed(id)) : newLooks}
        />
      ) : (
        <>
          {outfits.status === 'chosen' && shown !== null ? (
            <LargeLook
              name={moodNames[shown]}
              look={outfits.looks[shown]}
              maxHeight={maxHeight}
              developing={developing}
              newLooks={
                <Tag label="3 new looks" tilt={2} disabled={askedAgain} onPress={newLooks} />
              }
            />
          ) : (
            <Print
              size="large"
              width={printWidth('large', { drawn: 235, maxHeight })}
              tape
              tilt={-1.5}
              label="Developing"
            >
              <DevelopingPhoto />
            </Print>
          )}
          <View
            role="radiogroup"
            aria-label="Looks"
            style={[styles.choices, { maxWidth: Math.max(LEAST_CHOICES_WIDTH, content - 200) }]}
          >
            {MOODS.map((mood) => (
              <Choice
                key={mood}
                mood={mood}
                picture={pictures[mood]}
                selected={mood === shown}
                onSelect={() => setPicked(mood)}
                canRetry={canRetry(mood)}
                onRetry={() => save(() => retryLook(id, mood))}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

function titleFor({ ready, developing }: { readonly ready: number; readonly developing: number }) {
  if (developing > 0 && ready === 0) return 'Making your looks';
  if (developing > 0 && ready === 1) return 'Your first look';
  return 'Pick your look';
}

/** In the main button's place until there is a look to choose. */
function WaitingNote() {
  return (
    <View role="status" style={styles.waitingNote}>
      <Text style={styles.waitingWords}>
        {'This takes about a minute.\nWe save them if you leave.'}
      </Text>
    </View>
  );
}

/** When no outfits were chosen, or none of their pictures came out. */
function NoLooks({
  disabled,
  onRetry,
}: {
  readonly disabled: boolean;
  readonly onRetry: () => void;
}) {
  return (
    <View style={styles.noLooks}>
      <Notice>We couldn’t put your looks together.</Notice>
      <Tag label="Try again" disabled={disabled} onPress={onRetry} />
    </View>
  );
}

/** A finished look, with the clothes it is made of beside it. */
function LargeLook({
  name,
  look: { outfit, picture },
  maxHeight,
  developing,
  newLooks,
}: {
  readonly name: string;
  readonly look: Look;
  /** The most its print may take. */
  readonly maxHeight: number;
  /** How many of the other looks are still being made. */
  readonly developing: number;
  /** The way to three others, shown once none is being made. */
  readonly newLooks: ReactNode;
}) {
  const color = useBrandColor();
  return (
    <View style={styles.look}>
      <View>
        <Print
          size="large"
          width={printWidth('large', { drawn: 218, maxHeight })}
          tape
          tilt={-1.5}
          label={name}
        >
          {picture.status === 'ready' && (
            <StoredPhoto id={picture.photoId} accessibilityLabel={`${name} look`} />
          )}
        </Print>
      </View>
      <View style={styles.beside}>
        <Heading
          level="2"
          maxFontSizeMultiplier={MAX_SCRIPT_SCALE}
          style={[styles.fromCloset, { color: color('headline') }]}
        >
          From your closet
        </Heading>
        <View style={styles.pieces}>
          {outfit.garmentIds.map((garmentId, place) => (
            <Piece key={garmentId} garmentId={garmentId} tilt={pieceTilts[place % 4]!} />
          ))}
        </View>
        {outfit.missingPiece && <MissingPiece name={outfit.missingPiece} />}
        <View style={styles.besideFoot}>
          {developing > 0 ? (
            <View role="status">
              <Text style={styles.stillDeveloping}>
                {developing === 1
                  ? 'One more is still developing.'
                  : 'Two more are still developing.'}
              </Text>
            </View>
          ) : (
            <View style={styles.newLooks}>{newLooks}</View>
          )}
        </View>
      </View>
    </View>
  );
}

/** Degrees each piece's print is turned, by its place. */
const pieceTilts = [-3, 2, 1.5, -2];

function Piece({ garmentId, tilt }: { readonly garmentId: string; readonly tilt: number }) {
  const garment = useGarment(garmentId);
  if (!garment) return null;
  return (
    <View style={styles.piece}>
      <Print size="piece" tilt={tilt}>
        <StoredPhoto id={garment.photoId} accessibilityLabel={spokenName(garment.reading)} />
      </Print>
    </View>
  );
}

function MissingPiece({ name }: { readonly name: string }) {
  const color = useBrandColor();
  return (
    <StitchedPaper size="tile" style={styles.missing}>
      <Handwriting size={22} color={color('text')}>
        {`No ${name} to match yet`}
      </Handwriting>
    </StitchedPaper>
  );
}

/** A small print that makes its look the large one, once it has a picture. */
function Choice({
  mood,
  picture,
  selected,
  onSelect,
  canRetry,
  onRetry,
}: {
  readonly mood: Mood;
  readonly picture: LookPicture;
  readonly selected: boolean;
  readonly onSelect: () => void;
  readonly canRetry: boolean;
  readonly onRetry: () => void;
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
        disabled={picture.status !== 'ready'}
        tilt={choiceTilts[mood]}
      >
        <SmallLook mood={mood} picture={picture} />
      </PrintChoice>
      {picture.status === 'failed' && (
        <View style={[styles.retry, { bottom: retryBottoms[mood] }]}>
          <Tag
            label="Try again"
            accessibilityLabel={`Try the ${name} look again`}
            tilt={-3}
            disabled={!canRetry}
            onPress={onRetry}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { marginBottom: 12 },
  waitingNote: { minHeight: 68, justifyContent: 'center' },
  waitingWords: { textAlign: 'center', fontSize: 17, lineHeight: 24, fontWeight: 500 },
  look: { flexDirection: 'row', gap: 14, marginLeft: 4 },
  beside: { flex: 1 },
  fromCloset: { fontSize: 26, lineHeight: 26, marginBottom: 12 },
  pieces: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, rowGap: 10 },
  // Two to a row, also on a narrow iPhone.
  piece: { width: '47%', maxWidth: 56 },
  missing: { marginTop: 10, transform: [{ rotate: '-1.5deg' }] },
  besideFoot: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: 12, paddingBottom: 14 },
  // From near the screen's edge, as far over the large print as it needs to stay on one line.
  newLooks: { marginLeft: -76, marginRight: -14, alignItems: 'flex-end' },
  stillDeveloping: { fontSize: 15, lineHeight: 20, fontWeight: 500 },
  choices: {
    flexDirection: 'row',
    gap: 11,
    width: '100%',
    alignSelf: 'center',
    marginTop: 24,
    paddingHorizontal: 8,
  },
  choice: { flex: 1 },
  // Across the print, and past both its sides.
  retry: { position: 'absolute', left: -52, right: -30, alignItems: 'center' },
  noLooks: { alignItems: 'center', gap: 18, paddingTop: 40 },
});
