import { Text } from '@reactive/silk-native';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCloset } from '../closet/garment';
import { usePerson } from '../person/person';

/** Stands in until the real screen replaces this file. First setup already starts here. */
export function AskScreen() {
  const person = usePerson();
  const count = useCloset().length;
  if (!person) return <Redirect href="/film" />;
  if (count === 0) return <Redirect href="/clothes" />;
  return (
    <SafeAreaView>
      <Text>{`AskScreen: ${count} garments`}</Text>
    </SafeAreaView>
  );
}
