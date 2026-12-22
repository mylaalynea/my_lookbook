// One import per face: a package's index would put every face in the web export.
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { VujahdayScript_400Regular } from '@expo-google-fonts/vujahday-script/400Regular';

import { brandFonts } from '../brand/brand';

type FontName = keyof typeof brandFonts;

// The type fails the typecheck when a brand font gains a weight this lacks.
const files: { [Name in FontName]: Record<keyof (typeof brandFonts)[Name]['faces'], number> } = {
  script: { 400: VujahdayScript_400Regular },
  text: {
    400: Figtree_400Regular,
    500: Figtree_500Medium,
    600: Figtree_600SemiBold,
    700: Figtree_700Bold,
  },
};

function webFont(name: FontName) {
  return {
    fontFamily: brandFonts[name].family,
    fontDefinitions: Object.entries(files[name]).map(([weight, path]) => ({
      path,
      weight: Number(weight),
    })),
  };
}

/** The brand fonts for expo-font's `useFonts` on the web. */
export const webFonts = (Object.keys(brandFonts) as FontName[]).map(webFont);
