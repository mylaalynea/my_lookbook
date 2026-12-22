import { useNavigation } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { brandColor } from '../brand/brand';
import { goBack } from '../navigation/goBack';
import { StoredPhoto } from '../photos/StoredPhoto';
import { BrushButton } from '../ui/BrushButton';
import { Icon } from '../ui/Icon';
import { Notice } from '../ui/Notice';
import { Print, printWidth } from '../ui/Print';
import { Screen } from '../ui/Screen';
import { useScreenRoom } from '../ui/useScreenRoom';
import { useFilming } from './filming';
import { usePerson } from './person';

/** The title, the words under it, and the space around the print. */
const AROUND_PRINT = 160;

/** Films the person: once at setup, and again when they want a new video. */
export function FilmScreen() {
  const person = usePerson();
  const still = person?.stillIds[0];
  const navigation = useNavigation();
  const maxHeight = useScreenRoom().content - AROUND_PRINT;
  const { film, underWay, notice } = useFilming();
  const filmAndLeave = async () => {
    const filmed = await film();
    // Reading the video takes a while, and they may have gone back already.
    if (filmed && navigation.isFocused()) goBack();
  };
  return (
    <Screen
      // Beside the back arrow the drawn title wraps, and by then it isn't the first.
      title={person ? 'A video of you' : 'First, a video of you'}
      intro="Prop up your phone, step back so all of you shows, and turn around once."
      onBack={person && goBack}
      footer={
        <BrushButton
          label="Film my video"
          onPress={() => void filmAndLeave()}
          disabled={underWay}
        />
      }
    >
      {notice && (
        <View style={styles.notice}>
          <Notice>{notice}</Notice>
        </View>
      )}
      <View style={styles.print}>
        <Print
          size="large"
          width={printWidth('large', { drawn: 273, maxHeight })}
          tilt={1.5}
          tape
          label={underWay ? 'Developing' : 'Just you'}
        >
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
