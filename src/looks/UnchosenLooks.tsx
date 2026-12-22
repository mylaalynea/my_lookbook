/** The way back from the ask screen to looks the person left before choosing one. */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { MOODS, type Mood } from '../ai/contract';
import { Print } from '../ui/Print';
import { Tag } from '../ui/Tag';
import { type LookRequest, picturesOf } from './lookRequest';
import { SmallLook } from './SmallLook';

interface UnchosenProps {
  readonly request: LookRequest;
  readonly disabled: boolean;
}

function open({ id }: LookRequest) {
  router.push({ pathname: '/looks', params: { request: id } });
}

/** Where each print is in the fan, and the degrees it is turned. */
const places: Record<Mood, { readonly left: number; readonly top: number; readonly tilt: number }> =
  {
    safe: { left: 0, top: 8, tilt: -7 },
    bolder: { left: 38, top: 0, tilt: 1 },
    adventurous: { left: 76, top: 8, tilt: 8 },
  };

/**
 * The three looks in a small fan, to tap as well as `UnchosenTag`. Hidden from screen readers and the
 * keyboard, for which the tag alone is the way.
 */
export function UnchosenPrints({ request, disabled }: UnchosenProps) {
  const pictures = picturesOf(request.outfits);
  return (
    <Pressable
      aria-hidden
      tabIndex={-1}
      disabled={disabled}
      onPress={() => open(request)}
      style={styles.fan}
    >
      {MOODS.map((mood) => {
        const { left, top, tilt } = places[mood];
        return (
          <View key={mood} style={[styles.print, { left, top }]}>
            <Print size="fanned" tilt={tilt}>
              <SmallLook mood={mood} picture={pictures[mood]} />
            </Print>
          </View>
        );
      })}
    </Pressable>
  );
}

export function UnchosenTag({ request, disabled }: UnchosenProps) {
  const developing = Object.values(picturesOf(request.outfits)).some(
    ({ status }) => status === 'developing',
  );
  return (
    <Tag
      label={developing ? 'Developing' : 'See my looks'}
      accessibilityLabel={developing ? 'See my looks, still developing' : 'See my looks'}
      disabled={disabled}
      onPress={() => open(request)}
    />
  );
}

const styles = StyleSheet.create({
  fan: { width: 134, height: 98 },
  print: { position: 'absolute', width: 58 },
});
