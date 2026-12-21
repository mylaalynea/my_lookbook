// Lets this config import the app's TypeScript (the brand).
import 'tsx/cjs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

import { brand, brandColor, brandFont, brandFontFile } from './src/brand/brand';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: brand.name,
  // Placeholders until the app's name is settled; fixed after that, along with the bundle identifier.
  slug: 'my-lookbook',
  scheme: 'my-lookbook',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  platforms: ['ios', 'web'],
  backgroundColor: brandColor('light', 'ground'),
  ios: {
    bundleIdentifier: 'com.ntucker.mylookbook',
    supportsTablet: true,
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/favicon.png',
  },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  plugins: [
    ['expo-router', { asyncRoutes: false }],
    // Links the brand font into the iOS app, so it is there at launch.
    [
      'expo-font',
      {
        ios: {
          fonts: Object.values(brandFont.faces).map(
            (face) => `./node_modules/${brandFont.package}/${brandFontFile(face)}`,
          ),
        },
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        backgroundColor: brandColor('light', 'ground'),
        dark: {
          image: './assets/splash-icon-dark.png',
          backgroundColor: brandColor('dark', 'ground'),
        },
      },
    ],
  ],
});
