import { DataProvider } from '@data-client/react';
import { SilkProvider } from '@reactive/silk-native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { brand } from '../brand/brand';
import { themes } from '../theme/theme';
import { useScheme } from '../theme/useScheme';
import { webFonts } from '../theme/webFonts';

export default function RootLayout() {
  const theme = themes[useScheme()];
  // On the web, text draws in the system font until the brand font arrives, so
  // nothing waits on it. iOS has it built in (app.config.ts), so it loads nothing.
  useFonts(Platform.OS === 'web' ? webFonts : []);

  return (
    <DataProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SilkProvider theme={theme}>
          <Stack
            screenOptions={{
              title: brand.name,
              headerShown: false,
              contentStyle: { backgroundColor: theme.semantic.color.surface },
            }}
          />
        </SilkProvider>
      </GestureHandlerRootView>
    </DataProvider>
  );
}
