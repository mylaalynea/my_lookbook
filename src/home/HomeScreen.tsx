import { Heading, Stack, Text } from '@reactive/silk-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { brand } from '../brand/brand';
import { Logo } from '../brand/Logo';
import { useScheme } from '../theme/useScheme';

/** The brand and what the app is for. */
export function HomeScreen() {
  const scheme = useScheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      alwaysBounceVertical={false}
      // Fills the screen, and scrolls when enlarged text needs more.
      contentContainerStyle={[
        styles.screen,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <View style={styles.content}>
        <Stack gap="4" align="center">
          <Logo scheme={scheme} size={96} />
          <Heading level="1">{brand.name}</Heading>
          <Text tone="secondary" style={styles.purpose}>
            {brand.purpose}
          </Text>
        </Stack>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  content: { maxWidth: 400, paddingHorizontal: 24 },
  purpose: { textAlign: 'center' },
});
