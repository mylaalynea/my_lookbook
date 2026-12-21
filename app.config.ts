// Lets this config import the app's TypeScript (the brand).
import 'tsx/cjs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

import { brand, brandColor, brandFont, brandFontFile } from './src/brand/brand';

/**
 * The site's path on its host: `/my_lookbook` on GitHub Pages, and
 * `/my_lookbook/pr-preview/pr-<N>` for a pull request's preview. CI sets it.
 */
const baseUrl = process.env.EXPO_BASE_URL ?? '';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: brand.name,
  // Identifiers, not brand: they stay when the name changes.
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
    baseUrl,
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
