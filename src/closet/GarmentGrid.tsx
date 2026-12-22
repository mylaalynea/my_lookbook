import { Tooltip } from '@reactive/silk-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { StoredPhoto } from '../photos/StoredPhoto';
import { Icon } from '../ui/Icon';
import { useBrandColor } from '../ui/parts/useBrandColor';
import { Print } from '../ui/Print';
import type { Garment, GarmentReading } from './garment';

/** Degrees, by place in the grid. The pattern starts over after three rows. */
const tilts = [-2, 1.5, -1, 1.5, -1.5, 2, -1, 1.5, -2];
const tapedPlaces = [0, 4, 5];

/** Clothes as prints, three to a row. */
export function GarmentGrid({
  garments,
  taped = false,
  children,
}: {
  readonly garments: readonly Garment[];
  /** Leopard tape on a few of the prints. */
  readonly taped?: boolean;
  /** Takes the place after the last print. */
  readonly children?: ReactNode;
}) {
  return (
    <View style={[styles.grid, taped && styles.roomForTape]}>
      {garments.map((garment, index) => (
        <View key={garment.id} style={styles.cell}>
          <GarmentPrint garment={garment} place={index % tilts.length} taped={taped} />
        </View>
      ))}
      {children && <View style={styles.cell}>{children}</View>}
    </View>
  );
}

/** Its own component so that one garment's change redraws one print. */
function GarmentPrint({
  garment: { photoId, reading },
  place,
  taped,
}: {
  readonly garment: Garment;
  /** In the pattern of tilts and tape. */
  readonly place: number;
  readonly taped: boolean;
}) {
  return (
    <Print size="small" tilt={tilts[place]} tape={taped && tapedPlaces.includes(place)}>
      <StoredPhoto id={photoId} accessibilityLabel={spokenName(reading)} />
      {reading.status === 'failed' && <UnreadableMark />}
    </Print>
  );
}

function spokenName(reading: GarmentReading): string {
  switch (reading.status) {
    case 'read':
      return reading.description.summary;
    case 'waiting':
      return 'New clothes';
    case 'failed':
      return 'Unknown clothes';
  }
}

const UNREADABLE = "This photo can't be read, so looks leave it out. Try adding a clearer one.";

/** In the corner of a print. A tap says what is wrong. */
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
  // As large as a thumb needs, around a smaller plate.
  mark: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 44,
    height: 44,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  markPlate: { padding: 4, borderTopLeftRadius: 8 },
});
