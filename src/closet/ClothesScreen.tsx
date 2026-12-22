import { Text } from '@reactive/silk-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCloset } from './garment';

/** Stands in until the real screen replaces this file. */
export function ClothesScreen() {
  const count = useCloset().length;
  return (
    <SafeAreaView>
      <Text>{`ClothesScreen: ${count} garments`}</Text>
    </SafeAreaView>
  );
}
