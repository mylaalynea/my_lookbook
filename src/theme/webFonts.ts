// One import per face: the package's index would put every face in the web export.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';

import { type BrandFace, brandFont } from '../brand/brand';

// `satisfies` fails the typecheck when the brand font gains a face this lacks.
const files = {
  '400Regular': Inter_400Regular,
  '500Medium': Inter_500Medium,
  '600SemiBold': Inter_600SemiBold,
  '700Bold': Inter_700Bold,
} satisfies Record<BrandFace, number>;

/** The brand font for expo-font's `useFonts` on the web. */
export const webFonts = [
  {
    fontFamily: brandFont.family,
    fontDefinitions: Object.entries(brandFont.faces).map(([weight, face]) => ({
      path: files[face],
      weight: Number(weight),
    })),
  },
];
