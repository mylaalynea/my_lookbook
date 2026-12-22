import { Endpoint } from '@data-client/endpoint';
import { useDLE } from '@data-client/react';
import { Image, type ImageStyle } from 'expo-image';
import { type StyleProp, StyleSheet } from 'react-native';

import type { PhotoId, PhotoUri } from './photo';
import { locatePhoto } from './photoStore';

const getPhotoUri = new Endpoint(
  async (id: PhotoId): Promise<PhotoUri> => {
    try {
      return await locatePhoto(id);
    } catch (error) {
      // The frame stays empty, so this is the only trace of a lost photo.
      console.error(error);
      throw error;
    }
  },
  // `locatePhoto` promises an address that stays good for the session.
  { name: 'getPhotoUri', dataExpiryLength: Infinity },
);

/** One kept photo, filling its frame unless `style` sizes it; the frame is empty until it arrives. */
export function StoredPhoto({
  id,
  style = styles.fill,
  accessibilityLabel,
  decodeToFrame,
}: {
  id: PhotoId;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel: string;
  /**
   * Keeps the photo in memory at its frame's size on iOS, for a page of many. Only for a photo about
   * the shape of its frame: any other is enlarged to fill it, and looks soft.
   */
  decodeToFrame?: boolean;
}) {
  const { data: uri } = useDLE(getPhotoUri, id);
  return (
    <Image
      // Without it, the last photo stays up under the new label until the new one arrives.
      key={id}
      source={uri}
      style={style}
      accessible
      accessibilityLabel={accessibilityLabel}
      // The photo is already a file here: don't keep a second copy.
      cachePolicy="memory"
      enforceEarlyResizing={decodeToFrame}
    />
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, width: '100%' } });
