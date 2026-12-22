import { Text } from '@reactive/silk-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCloset } from './garment';

/** Stands in until the real screen replaces this file. */
export function ClosetScreen() {
  const count = useCloset().length;
  return (
    <SafeAreaView>
      <Text>{`ClosetScreen: ${count} garments`}</Text>
    </SafeAreaView>
  );
}
