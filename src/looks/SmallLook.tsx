import { StyleSheet, View } from 'react-native';

import type { Mood } from '../ai/contract';
import { brandColor } from '../brand/brand';
import { StoredPhoto } from '../photos/StoredPhoto';
import { type DevelopingPart, DevelopingPhoto } from '../ui/DevelopingPhoto';
import type { LookPicture } from './lookRequest';

/** No two look alike while they develop. */
const parts = { safe: 'left', bolder: 'right', adventurous: 'top' } as const satisfies Record<
  Mood,
  DevelopingPart
>;

/** The picture in a small print of one look. The print around it says which look it is. */
export function SmallLook({
  mood,
  picture,
}: {
  readonly mood: Mood;
  readonly picture: LookPicture;
}) {
  switch (picture.status) {
    case 'ready':
      return <StoredPhoto id={picture.photoId} accessibilityLabel={`${mood} look`} />;
    case 'developing':
      return <DevelopingPhoto part={parts[mood]} />;
    case 'failed':
      return <View style={styles.failed} />;
  }
}

const styles = StyleSheet.create({
  failed: { flex: 1, backgroundColor: brandColor('light', 'blankPhoto') },
});
