import { Tooltip } from '@reactive/silk-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { StoredPhoto } from '../photos/StoredPhoto';
import { DevelopingPhoto } from '../ui/DevelopingPhoto';
import { Icon } from '../ui/Icon';
import { useBrandColor } from '../ui/parts/useBrandColor';
import { Print, smallPictureCorner } from '../ui/Print';
import { Springy } from '../ui/Springy';
import { type Garment, spokenName } from './garment';

/** Degrees, by place in the grid. The pattern starts over after three rows. */
const tilts = [-2, 1.5, -1, 1.5, -1.5, 2, -1, 1.5, -2];
const tapedPlaces = [0, 4, 5];

const developingParts = ['left', 'right', 'top'] as const;

/** Clothes as prints, three to a row. */
export function GarmentGrid({
  garments,
  developing = 0,
  taped = false,
  onSelect,
  children,
  note,
}: {
  readonly garments: readonly Garment[];
  /** How many more are on their way: each has a print that is still developing. */
  readonly developing?: number;
  /** Leopard tape on a few of the prints. */
  readonly taped?: boolean;
  /** Makes each print a button. */
  readonly onSelect?: (garmentId: string) => void;
  /** Takes the place after the last print. */
  readonly children?: ReactNode;
  /** Takes the two places after that, on the next row when they don't fit on this one. */
  readonly note?: ReactNode;
}) {
  return (
    <View style={[styles.grid, taped && styles.roomForTape]}>
      {garments.map((garment, index) => (
        <View key={garment.id} style={styles.cell}>
          <GarmentPrint
            garment={garment}
            place={index % tilts.length}
            taped={taped}
            onSelect={onSelect}
          />
        </View>
      ))}
      {Array.from({ length: developing }, (_, index) => {
        const place = garments.length + index;
        return (
          <View key={`developing ${index}`} style={styles.cell} aria-hidden>
            <Print size="small" tilt={tilts[place % tilts.length]}>
              <DevelopingPhoto part={developingParts[place % developingParts.length]} />
            </Print>
          </View>
        );
      })}
      {children && <View style={styles.cell}>{children}</View>}
      {note && <View style={styles.noteCell}>{note}</View>}
    </View>
  );
}

/** Its own component so that one garment's change redraws one print. */
function GarmentPrint({
  garment: { id, photoId, reading },
  place,
  taped,
  onSelect,
}: {
  readonly garment: Garment;
  /** In the pattern of tilts and tape. */
  readonly place: number;
  readonly taped: boolean;
  readonly onSelect?: (garmentId: string) => void;
}) {
  const name = spokenName(reading);
  const print = (
    <Print size="small" tilt={tilts[place]} tape={taped && tapedPlaces.includes(place)}>
      <StoredPhoto id={photoId} accessibilityLabel={name} />
    </Print>
  );
  return (
    <View>
      {onSelect ? (
        <Springy accessibilityLabel={name} onPress={() => onSelect(id)}>
          {print}
        </Springy>
      ) : (
        print
      )}
      {/* Over the print and not in it: a screen reader can't reach a button inside a button. */}
      {reading.status === 'failed' && <UnreadableMark />}
    </View>
  );
}

const UNREADABLE = "This photo can't be read, so looks leave it out. Try adding a clearer one.";

/** In the corner of a print's picture. A tap says what is wrong. */
function UnreadableMark() {
  const color = useBrandColor();
  return (
    <Tooltip.Root>
      <Tooltip.Trigger accessible role="img" accessibilityLabel={UNREADABLE} style={styles.mark}>
        <View style={[styles.markPlate, { backgroundColor: color('surface') }]}>
          <Icon name="warning" size={22} color="accent" />
        </View>
      </Tooltip.Trigger>
      <Tooltip.Content>{UNREADABLE}</Tooltip.Content>
    </Tooltip.Root>
  );
}

const GAP = 10;

const styles = StyleSheet.create({
  // Prints start 8 further in than the screen's cards. Each cell holds half a gap on both sides,
  // so three thirds fill a row at any width.
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, marginHorizontal: 8 - GAP / 2 },
  roomForTape: { rowGap: 26 },
  cell: { width: `${100 / 3}%`, paddingHorizontal: GAP / 2 },
  noteCell: { width: `${200 / 3}%`, paddingHorizontal: GAP / 2, alignSelf: 'center' },
  // As large as a thumb needs, around a smaller plate.
  mark: {
    position: 'absolute',
    ...smallPictureCorner,
    width: 44,
    height: 44,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  markPlate: { padding: 4, borderTopLeftRadius: 8 },
});
