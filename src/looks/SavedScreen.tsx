import { Heading } from '@reactive/silk-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { StoredPhoto } from '../photos/StoredPhoto';
import { BrushButton } from '../ui/BrushButton';
import { Print } from '../ui/Print';
import { Screen } from '../ui/Screen';
import { Tag } from '../ui/Tag';
import { Wordmark } from '../ui/Wordmark';
import { requestTitle, savedPhotoId, useLookRequest } from './lookRequest';

/** How long after this screen opens a tap can still be the second one of a double tap. */
const STRAY_TAP_MS = 500;

/** Shows the look the person just picked, now in their lookbook. */
export function SavedScreen() {
  const { request: requestId } = useLocalSearchParams<{ request?: string }>();
  const request = useLookRequest(requestId);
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
      title={<Wordmark />}
      footer={<BrushButton label="Ask for another" onPress={askForAnother} />}
    >
      <View style={styles.print}>
        <Print size="large" tape tilt={2} label={title} labelIcon="heart">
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
  print: { width: 249, alignSelf: 'center', marginTop: 8 },
  photo: { flex: 1 },
  saved: { marginTop: 24, textAlign: 'center' },
  tag: { alignItems: 'center' },
});
