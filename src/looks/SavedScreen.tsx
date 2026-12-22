import { Heading } from '@reactive/silk-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { StoredPhoto } from '../photos/StoredPhoto';
import { BrushButton } from '../ui/BrushButton';
import { Print, printWidth } from '../ui/Print';
import { Screen } from '../ui/Screen';
import { clamp } from '../ui/screenRoom';
import { Tag } from '../ui/Tag';
import { useScreenRoom } from '../ui/useScreenRoom';
import { LETTERING_SHAPE, Wordmark } from '../ui/Wordmark';
import { requestTitle, savedPhotoId, useLookRequest } from './lookRequest';

/** How long after this screen opens a tap can still be the second one of a double tap. */
const STRAY_TAP_MS = 500;

/** The lettering, the words and tag under the print, and the space around it. */
const AROUND_PRINT = 237;

/** Shows the look the person just picked, now in their lookbook. */
export function SavedScreen() {
  const { request: requestId } = useLocalSearchParams<{ request?: string }>();
  const request = useLookRequest(requestId);
  const { content } = useScreenRoom();
  const lettering = clamp(content - 340, 140, 190);
  const maxHeight = content - AROUND_PRINT + (190 - lettering) * LETTERING_SHAPE;
  const [openedAt] = useState(() => performance.now());
  const photoId = request && savedPhotoId(request);
  if (!photoId) return <Redirect href="/" />;
  const title = requestTitle(request);
  const askForAnother = () => {
    // "Choose this one" was in the same place, so tapping it twice would leave without showing this.
    // Not shown as disabled: that would only flicker.
    if (performance.now() - openedAt < STRAY_TAP_MS) return;
    router.dismissTo('/');
  };
  return (
    <Screen
      title={<Wordmark width={lettering} />}
      footer={<BrushButton label="Ask for another" onPress={askForAnother} />}
    >
      <View style={styles.print}>
        <Print
          size="large"
          width={printWidth('large', { drawn: 249, maxHeight, longLabel: true })}
          tape
          tilt={2}
          label={title}
          labelIcon="heart"
        >
          <StoredPhoto id={photoId} style={styles.photo} accessibilityLabel="The look you picked" />
        </Print>
      </View>
      <Heading level="2" size="lg" style={styles.saved}>
        Saved
      </Heading>
      <View style={styles.tag}>
        <Tag label="See my lookbook" tilt={-1.5} onPress={() => router.push('/lookbook')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  print: { marginTop: 8 },
  photo: { flex: 1 },
  saved: { marginTop: 24, textAlign: 'center' },
  tag: { alignItems: 'center' },
});
