Read `GOALS.md` first: what My Lookbook is for, who uses it, and its platforms.

My Lookbook is an Expo app (Expo Router, TypeScript) for iOS, with a mobile-first interface. The web
build is a static export, used for checks and published from `main` to GitHub Pages
(https://mylaalynea.github.io/my_lookbook/). A pull request has no preview, so show a visible change
with screenshots in it. What will run on a server is undecided (`GOALS.md`, "Still open").

## iOS without a Mac

There is no Mac to build or run the iOS app on, so a change is only ever seen working on web.
Write every change so that it should also work on iOS:

- Design for an iPhone: controls a thumb can reach and tap, and nothing that needs a
  hover, a right click or a keyboard shortcut. Judge the design, and take pull request screenshots,
  in the web build at 393x852 with touch on. Desktop only has to fit without breaking.
- Before using an API or a library, confirm in its docs or types that it supports iOS. Where web
  and iOS differ, write the iOS side too (`Platform.OS`, or a `.web.tsx` file beside the native one).
- Read the iOS branch of the change once more before calling it done: safe areas, enlarged text, the keyboard,
  touch and gestures, permission prompts and their usage texts (`ios.infoPlist` in
  `app.config.ts`), and shadows, fonts and scrolling, which web draws differently.
- `yarn check:native` generates the Xcode project from the app config and bundles the code for
  iOS, both on Linux. It does not compile or run the app.
- When a change includes something web can't show (native config or code, or behavior that differs on
  iOS), say in the pull request what is untested on iOS. Working on web is not proof for iOS.

## Checks

Run all of these before calling any task done. CI runs the same ones.

```sh
yarn check                            # format, lint, typecheck, unit tests
yarn export:web && yarn test:layout   # the exported site at iPhone sizes and three desktop heights: every page, and the whole flow
yarn check:native                     # the iOS project and bundle; regenerates ios/
```

Where Playwright's own browser can't be downloaded, point the layout check at a local Chromium with
`PLAYWRIGHT_CHROMIUM_PATH`. Where `repo.yarnpkg.com` can't be reached, set
`COREPACK_NPM_REGISTRY=https://registry.npmjs.org` (and `NODE_USE_ENV_PROXY=1` behind a proxy).

## Choices to keep

- Expo changes with every SDK: before using an Expo or React Native API, read the docs for the
  installed major (`https://docs.expo.dev/versions/v<major>.0.0/`, major from `expo` in
  `package.json`), or the package's types when the docs can't be reached.
- Add packages with `npx expo install`, which picks versions that match the SDK
  (`EXPO_OFFLINE=1` when Expo's servers can't be reached). Prefer Expo's own modules; use no code
  or library that iOS or web lacks. Yarn's release age gate stays on: when a version is
  quarantined, take the newest one that isn't.
- `ios/` is generated and never committed: native behavior goes in `app.config.ts` and config
  plugins.
- Routes live in `src/app/`, where every file but `_layout.tsx` and `+html.tsx` is a route (a test
  there breaks the export);
  everything else goes outside it, so a screen lives outside it and its route re-exports it.
- The router runs every navigation in a transition; `src/navigation/transitions.ts` sets that before
  the router loads, so keep it the first import in `index.ts`. Keep `asyncRoutes` off, and typed
  routes and the React Compiler on.
- A window can be any height: `useScreenRoom()` (`src/ui/`) says what a screen has between its margins
  and its button, and a `Print`'s `fit` draws it as large as fits. Judge a
  new screen at 1280x620 and 1280x1440 too.
- The first render is pre-rendered: it reads no window size, color scheme, search params or
  suspended data. Read those after hydration, as `src/theme/useScheme.ts` does.
- The published site sits under a path (`EXPO_BASE_URL`, set by `pages.yml`): link with the router and
  `require` files, because an address written as `/file.png` breaks there.
- The export builds only paths known at build time. A page for anything the user makes (an id, say)
  takes it as a search param, read after the first render.
- A library that needs the DOM runs in an Expo DOM component, so iOS keeps the feature.
- State: Reactive Data Client, on-device work included (`@data-client/endpoint` wraps local async
  work); no other state library. Read the matching `data-client-*` skill before writing, changing
  or debugging code that loads or changes data. After adding, removing or upgrading
  `@data-client/*` packages, run `yarn data-client-skills` and commit the skill links.
- UI: Silk (`@reactive/silk-native`), from tarballs in `vendor/` until it is on npm; rebuild them
  with `scripts/vendor-silk.sh <reactive/silk checkout>`. Use Silk's components and theme tokens rather than hand-styled
  views.
- Brand: the name, colors (in OKLCH) and the two fonts are written only in `src/brand/brand.ts`, and the
  logo's shape in `src/brand/`; `src/theme/webFonts.ts` imports those fonts' files. Everything else reads them there or uses a Silk token. The
  slug, URL scheme and bundle identifier in `app.config.ts` never change.
- The PNGs in `assets/` (not `assets/ui/`) and `docs/brand/` are drawn by `yarn icons` from `src/brand/`: rerun it
  after changing the brand, and never edit the PNGs by hand.
- The approved drawings (linked from the plans in `docs/plans/`) win over the UI rules below and over Silk's own look.
- UI rules: explanations live in tooltips (a tap on a phone), not text blocks; a control that does
  nothing right now is shown disabled; icons over text labels; each area of a screen has one way to
  change what it shows; motion is springs, and gestures run on the UI thread.
- AI: call it only through `src/ai/ai.ts`, the one file that names an implementation. Each
  implementation passes the tests in `src/ai/contractTests.ts`. While it is the placeholder, words
  such as `[fail bolder]` or `[slow]` in a request bring up failures and waits (`src/ai/placeholder/work.ts`).
- Records (`src/records/`) are the only lasting state: change one with its store's `update`, and
  read it in React with its feature's hook, such as `useCloset`. Never change an Entity's
  `static key`, and give a new field a fallback: the person's saved records don't have it.
- Photos: records hold the id that `savePhoto` returns, never an address, and `StoredPhoto` draws it.
  Don't delete photos or records: saved looks point to them.
- Make pictures on web with `OffscreenCanvas`, in a worker when there can be many
  (`src/capture/toPhoto.web.ts`): Chromium can hold back each `canvas.toBlob()` for a second.
- In a component, write `onPress={() => void start()}` for an async handler, not `onPress={start}`.
  After awaited work, navigate only if `useNavigation().isFocused()`: the person may have left.
- An image in `assets/` needs a file without `@2x` or `@3x` in its name: with only those, web gets a
  404 and Jest can't find it.
- Tests sit beside the code and import `describe`, `it` and `expect` from `@jest/globals`.

## Test traps

- `renderScreen(element, { url })` in `src/testing/` gives a screen all it needs and turns on fake
  timers. Put records in before the call, or inside `act()`. `src/looks/testing/chosenRequest.ts`
  builds a request with its outfits chosen. Use a new request id per test: `singleFlight` keeps
  unfinished work under the old one.
- In Jest, Expo replaces `fetch`, `structuredClone` and `URL.createObjectURL` with versions that
  can't handle a `Blob`. Put Node's back with `runInThisContext`, as `src/photos/photoStore.test.ts`
  does.
- Jest's `transformIgnorePatterns` must let `standard-navigation` through, or no test can import
  `expo-router`.
- A callback parameter named `use` fails lint, which takes it for React's `use`.

When you work out a non-obvious procedure or trap, write it down briefly in the same task: in this
file, or where its topic lives with a link from here.

## Multi-agent projects

Agents working through a Claude project also follow `PROJECTS.md`.
