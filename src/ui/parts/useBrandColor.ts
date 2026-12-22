import { type BrandColor, brandColor } from '../../brand/brand';
import { useScheme } from '../../theme/useScheme';

/** The brand's colors in the device's scheme, by name. */
export function useBrandColor(): (name: BrandColor) => string {
  const scheme = useScheme();
  return (name) => brandColor(scheme, name);
}
