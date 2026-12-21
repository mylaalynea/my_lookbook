import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { brand, brandColor } from '../brand/brand';

/** The web page every route is pre-rendered into. iOS never loads it. */
export default function Html({ children }: PropsWithChildren) {
  // The app's scripts and styles: without these the page never starts.
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <title>{brand.name}</title>
        <meta name="description" content={brand.purpose} />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <ScrollViewStyleReset />
        {/* The page's own background, before the app draws. */}
        <style>{`body{background:${brandColor('light', 'ground')}}@media(prefers-color-scheme:dark){body{background:${brandColor('dark', 'ground')}}}`}</style>
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
