import { Heading } from '@reactive/silk-native';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { goBack } from '../navigation/goBack';
import { StoredPhoto } from '../photos/StoredPhoto';
import { BrushButton } from '../ui/BrushButton';
import { Figure, FIGURE_SHAPE } from '../ui/Figure';
import { Print } from '../ui/Print';
import { Screen } from '../ui/Screen';
import { clamp } from '../ui/screenRoom';
import { useScreenRoom } from '../ui/useScreenRoom';
import { Wordmark } from '../ui/Wordmark';
import { type LookRequest, requestTitle, savedPhotoId, useLookbook } from './lookRequest';

/** Every saved look, newest first. */
export function LookbookScreen() {
  const requests = useLookbook();
  return (
    <Screen
      title={<Wordmark />}
      onBack={goBack}
      footer={<BrushButton label="Ask for a new look" onPress={() => router.dismissTo('/')} />}
    >
      {requests.length === 0 ? <Empty /> : <Prints requests={requests} />}
    </Screen>
  );
}

function Empty() {
  const room = useScreenRoom();
  return (
    <View style={styles.empty}>
      {/* Leaves room for the lettering above it and the words under it. */}
      <Figure width={clamp((room.content - 170) / FIGURE_SHAPE, 120, 215)} />
      <Heading level="2" size="lg">
        Nothing saved yet
      </Heading>
    </View>
  );
}

/** How far the prints lean, in turn. The first three are as drawn. */
const TILTS = [-2, 1.5, 1.5, -1.5, -1, 2, 1, -2] as const;

/** Prints in two columns, then the sketch in the next place. */
function Prints({ requests }: { readonly requests: readonly LookRequest[] }) {
  return (
    <View style={styles.prints}>
      {requests.map((request, index) => (
        <View key={request.id} style={[styles.place, index % 2 === 1 && styles.right]}>
          <SavedPrint
            request={request}
            tilt={TILTS[index % TILTS.length]!}
            // Further down, tape would reach over the label above it.
            tape={index < 2}
          />
        </View>
      ))}
      <View style={[styles.place, styles.sketch]}>
        <Figure width={176} />
      </View>
    </View>
  );
}

function SavedPrint({
  request,
  tilt,
  tape,
}: {
  readonly request: LookRequest;
  readonly tilt: number;
  readonly tape: boolean;
}) {
  const photoId = savedPhotoId(request);
  return (
    <Print size="medium" label={requestTitle(request)} tilt={tilt} tape={tape}>
      {photoId !== undefined && (
        <StoredPhoto
          id={photoId}
          style={styles.photo}
          accessibilityLabel={`You in the ${request.savedMood} look`}
          decodeToFrame
        />
      )}
    </Print>
  );
}

const styles = StyleSheet.create({
  empty: { flexGrow: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 12 },
  prints: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
    paddingHorizontal: 10,
  },
  // 154 of the 337 between the edges, as drawn.
  place: { width: '45.7%' },
  // Takes no space: the sketch below always leaves room for it.
  right: { top: 18 },
  // As drawn: 10 below its row in either column.
  sketch: { alignItems: 'center', marginTop: 10 },
  photo: { flex: 1 },
});
