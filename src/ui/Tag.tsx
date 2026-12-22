import { StyleSheet, View } from 'react-native';

import { tag, type TagPart, tagRing, tagString } from '../../assets/ui';
import { brandColor } from '../brand/brand';
import { useScheme } from '../theme/useScheme';
import { Icon, type IconName } from './Icon';
import { Art } from './parts/Art';
import { Handwriting } from './parts/Handwriting';
import { aroundShape, StitchedShape } from './parts/StitchedShape';
import { useBrandColor } from './parts/useBrandColor';
import { Springy } from './Springy';

/** A secondary button: a clothing tag as wide as its label, its loop of string included. */
export function Tag({
  label,
  icon,
  tone = 'pink',
  tilt = -2,
  onPress,
  disabled,
  accessibilityLabel = label,
}: {
  readonly label: string;
  readonly icon?: IconName;
  /** White is for the way to another screen, over the wash. */
  readonly tone?: 'pink' | 'white';
  /** Degrees, clockwise. Turn neighbors different ways. */
  readonly tilt?: number;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  /** When the label alone doesn't say what the button is for. */
  readonly accessibilityLabel?: string;
}) {
  const scheme = useScheme();
  const color = useBrandColor();
  const colors = {
    pink: { plate: color('tag'), stitches: color('tagStitch'), hole: color('surface') },
    white: {
      plate: color('whiteTag'),
      // In the drawings a white tag keeps its stitches' color in the dark, but not its hole's.
      stitches: brandColor('light', 'cardStitch'),
      hole: scheme === 'light' ? color('cardStitch') : color('tagStitch'),
    },
  }[tone];
  const stringColor = scheme === 'light' ? color('accent') : brandColor('light', 'tag');
  return (
    <View style={styles.place}>
      <Springy
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        disabled={disabled}
        tilt={tilt}
        style={styles.tag}
      >
        <View style={styles.plate}>
          <StitchedShape
            art={tag}
            tint={colors.plate}
            shadow={{ y: 4, blur: 6, opacity: 0.24 }}
            stitches={{ path: stitches, color: colors.stitches, width: 1.2, dashes: [4, 3] }}
          />
          <View style={[styles.hole, { backgroundColor: colors.hole }]} />
          <Art art={tagRing} style={styles.ring} />
          <Art art={tagString} tint={stringColor} style={styles.string} />
          {icon && <Icon name={icon} size={22} color="onPaper" />}
          <Handwriting size={26} color={color('onPaper')} style={styles.label}>
            {label}
          </Handwriting>
        </View>
      </Springy>
    </View>
  );
}

/** Just inside the plate's edge, around its point. */
function stitches({ width, height }: { readonly width: number; readonly height: number }) {
  return `M20 7.5H${width - 6}V${height - 7.5}H20L8 ${height - 20}Q6 ${height / 2} 8 20Z`;
}

/** Keeps a part's place from the middle of the plate, however tall the plate grows. */
function beside({ left, top }: TagPart) {
  return { position: 'absolute', left, top: '50%', marginTop: top - tag.height / 2 } as const;
}

const styles = StyleSheet.create({
  // Where its parent stretches it, the tag itself still doesn't.
  place: { flexDirection: 'row', flexShrink: 1, pointerEvents: 'box-none' },
  // The string hangs this far out.
  tag: { flexShrink: 1, paddingLeft: -tagString.left },
  plate: {
    minWidth: 114,
    minHeight: tag.height,
    ...aroundShape,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingLeft: 30,
    paddingRight: 16,
  },
  label: { flexShrink: 1, paddingTop: 6, paddingBottom: 3 },
  // In the middle of the ring.
  hole: {
    position: 'absolute',
    left: 16,
    top: '50%',
    marginTop: -3,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  ring: beside(tagRing),
  string: beside(tagString),
});
