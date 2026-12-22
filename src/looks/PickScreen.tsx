import { Text } from '@reactive/silk-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLookRequest } from './lookRequest';

/** Stands in until the real screen replaces this file. */
export function PickScreen() {
  const { request } = useLocalSearchParams<{ request?: string }>();
  const count = useLookRequest(request) ? 1 : 0;
  return (
    <SafeAreaView>
      <Text>{`PickScreen: ${count} requests`}</Text>
    </SafeAreaView>
  );
}
