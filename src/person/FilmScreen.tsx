import { Text } from '@reactive/silk-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePerson } from './person';

/** Stands in until the real screen replaces this file. */
export function FilmScreen() {
  const count = usePerson()?.stillIds.length ?? 0;
  return (
    <SafeAreaView>
      <Text>{`FilmScreen: ${count} stills`}</Text>
    </SafeAreaView>
  );
}
