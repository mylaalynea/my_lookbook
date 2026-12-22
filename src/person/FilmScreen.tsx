import { useLoading } from '@data-client/react';
import { useNavigation } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { brandColor } from '../brand/brand';
import { captureNotice, filmPerson } from '../capture/capture';
import { goBack } from '../navigation/goBack';
import { StoredPhoto } from '../photos/StoredPhoto';
import { BrushButton } from '../ui/BrushButton';
import { Icon } from '../ui/Icon';
import { Notice } from '../ui/Notice';
import { Print } from '../ui/Print';
import { Screen } from '../ui/Screen';
import { usePerson } from './person';
import { savePerson } from './savePerson';

/** Films the person: once at setup, and again when they want a new video. */
export function FilmScreen() {
  const person = usePerson();
  const still = person?.stillIds[0];
  const { film, filming, notice } = useFilming();
  return (
    <Screen
      // Beside the back arrow the drawn title wraps, and by then it isn't the first.
      title={person ? 'A video of you' : 'First, a video of you'}
      intro="We use it to show looks on you. You can change it any time in My closet."
      onBack={person && goBack}
      footer={<BrushButton label="Film my video" onPress={() => void film()} disabled={filming} />}
    >
      {notice && (
        <View style={styles.notice}>
          <Notice>{notice}</Notice>
        </View>
      )}
      <View style={styles.print}>
        <Print size="large" tilt={1.5} tape label={filming ? 'Developing' : 'Just you'}>
          {still ? (
            <StoredPhoto id={still} style={styles.still} accessibilityLabel="You" />
          ) : (
            <View style={styles.noStill}>
              <Icon name="camera" size={56} color="onPaper" />
            </View>
          )}
          <ViewfinderCorners />
        </Print>
      </View>
    </Screen>
  );
}

/** Films, keeps the stills and leaves the screen, or says why it couldn't. */
function useFilming() {
  const navigation = useNavigation();
  const [notice, setNotice] = useState<string | null>(null);
  const [film, filming] = useLoading(async () => {
    setNotice(null);
    const filmedAt = Date.now();
    try {
      const captured = await filmPerson();
      setNotice(captureNotice(captured));
      if (captured.status !== 'taken' || captured.photos.length === 0) return;
      await savePerson(captured.photos, filmedAt);
    } catch (error) {
      console.error(error);
      setNotice("Your video couldn't be saved. Try again.");
      return;
    }
    // Reading the video takes a while, and they may have gone back already.
    if (navigation.isFocused()) goBack();
  }, [navigation]);
  return { film, filming, notice };
}

/** The four corner marks of a camera's view, over a large print's picture and in its shape. */
function ViewfinderCorners() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 251 429" fill="none" aria-hidden>
      <Path
        d="M18 46V18H46M205 18H233V46M233 383V411H205M46 411H18V383"
        stroke={brandColor('light', 'print')}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  notice: { marginBottom: 32 },
  print: { marginTop: 10 },
  still: { flex: 1 },
  noStill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
