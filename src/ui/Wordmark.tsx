import { Image } from 'react-native';

import { lettering } from '../../assets/ui';
import { brand } from '../brand/brand';
import { useScheme } from '../theme/useScheme';

/** The "My Lookbook" lettering. */
export function Wordmark({
  width = 190,
}: {
  /** The ask screen's is 126. */
  readonly width?: number;
}) {
  const art = lettering[useScheme()];
  return (
    <Image
      source={art.source}
      style={{ width, height: (width * art.height) / art.width }}
      accessible
      accessibilityLabel={brand.name}
    />
  );
}
