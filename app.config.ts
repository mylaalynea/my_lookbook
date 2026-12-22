// Lets this config import the app's TypeScript (the brand).
import 'tsx/cjs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

import { brand, brandColor, brandFontFiles, brandFonts } from './src/brand/brand';

/** The site's path on its host, such as `/my_lookbook` on GitHub Pages. `pages.yml` sets it. */
const baseUrl = process.env.EXPO_BASE_URL ?? '';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: brand.name,
  // Identifiers: these and the bundle identifier never change.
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
    // Links the brand fonts into the iOS app, so they are there at launch.
    [
      'expo-font',
      {
        ios: {
          fonts: Object.values(brandFonts).flatMap((font) =>
            Object.values(brandFontFiles(font)).map((file) => `./node_modules/${file}`),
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
    'expo-image',
    'expo-sqlite',
    [
      'expo-image-picker',
      {
        cameraPermission: `${brand.name} uses the camera to film you and to photograph your clothes.`,
        microphonePermission: `iOS asks for the microphone whenever an app films a video. ${brand.name} uses only the picture.`,
        photosPermission: `${brand.name} uses the photos you choose of your clothes and of looks you like.`,
      },
    ],
  ],
});
