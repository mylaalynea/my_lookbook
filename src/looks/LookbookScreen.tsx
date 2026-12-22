import { Text } from '@reactive/silk-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLookbook } from './lookRequest';

/** Stands in until the real screen replaces this file. */
export function LookbookScreen() {
  const count = useLookbook().length;
  return (
    <SafeAreaView>
      <Text>{`LookbookScreen: ${count} looks`}</Text>
    </SafeAreaView>
  );
}
