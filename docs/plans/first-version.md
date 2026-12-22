# First version: technical design and pieces

The app works from start to finish on web, for one person, with a placeholder in place of the AI.
The person films themselves, photographs their clothes, asks for a look in words or with a picture,
picks one of three looks, and finds it again in their lookbook. A real AI later replaces the
placeholder one function at a time, and no screen changes.

- What each screen shows: the approved UI design plan,
  `/mnt/project-files/ui-design-plan/ui-design-plan.md`, with drawings in `screens/`, exact values
  in `gen5.py` and artwork in `art/`. Where it conflicts with a UI rule in `AGENTS.md`, the drawings
  win.
- Not in this version: a real AI, a server, accounts, deleting data for good, and App Store
  requirements. Which AI, its cost and its prompts are a separate decision.

## How the parts fit

```
src/app/         routes; each re-exports one screen
src/navigation/  the stack, and transitions
src/person/      the person's stills; FilmScreen
src/closet/      garments; ClothesScreen, ClosetScreen
src/looks/       requests and their looks; AskScreen, PickScreen, SavedScreen, LookbookScreen
src/ai/          the AI contract, the one file that picks implementations, the placeholder
src/capture/     camera, photo library, stills from a video
src/photos/      picture files on the device, and the component that draws one
src/records/     small JSON records on the device
src/jobs/        runs one job once at a time
src/testing/     what a screen needs around it in a test
src/deviceData/  feeds the records into Data Client
src/ui/          the approved look: wash, print, tag, brush button, stitched paper
src/theme/, src/brand/
```

Imports go one way: screens use their feature's data and `ui`; `looks` uses `closet` and `person`;
all three use `ai`, `photos` and `records`. `ai`, `capture`, `ui`, `photos`, `records` and `jobs`
import no feature. Only `deviceData` knows every feature's records.

One request, end to end: `AskScreen` calls `askForLooks(idea)`, which writes a request record and
returns its id at once. `src/looks` then has the garments described, has three outfits chosen, and
renders three pictures at the same time. It writes each result to the record as it arrives. Every
write reaches Data Client, so `PickScreen` redraws. No screen waits on a promise from the AI, so
leaving a screen stops nothing.

## Swappable AI

`src/ai/contract.ts` (already in the repository) defines three function types and the rules every
implementation follows:

| Function          | Gets                                                       | Returns                             |
| ----------------- | ---------------------------------------------------------- | ----------------------------------- |
| `describeGarment` | one clothing photo                                         | its kind and a short summary        |
| `chooseOutfits`   | every readable garment (photo, description), and the idea  | three outfits: garment ids, by mood |
| `renderLook`      | the person's stills, the outfit's garments, mood, the idea | one picture                         |

Each call carries a `jobId`: the garment's id, the request's id, or `<request id>/<mood>`. It stays
the same when the app asks again, so a real provider's server can return the picture it already made
instead of charging twice.

`src/ai/ai.ts` is the only file that names an implementation, and the only one the app imports
functions from:

```ts
export const describeGarment: DescribeGarment = placeholder.describeGarment;
export const chooseOutfits: ChooseOutfits = placeholder.chooseOutfits;
export const renderLook: RenderLook = placeholder.renderLook;
```

To swap one, add `src/ai/<provider>/` and change its line. The three may come from different
providers. A real one calls a small server that holds the key: a key never goes in the app.

### The placeholder

`src/ai/placeholder/`: no network, and the same input order gives the same result.

- `describeGarment` cycles through top, bottom, shoes, outerwear, one-piece, accessory in the order
  it is called, so any six photos make a varied closet. It can't tell what is in a photo. It always
  rejects a photo less than 64 pixels wide, which is how to see a garment that can't be read.
- `chooseOutfits` builds three outfits by kind, as different as the closet allows.
- `renderLook` draws, on web, one tall JPEG: the person's first still, the outfit's garment photos
  beside it, and the words "Placeholder" and the mood. So a check can see that the right person and
  clothes went in. On iOS it returns the person's first still.
- Delays: 0.3 s to describe, 0.8 s to choose, then 1.5, 3 and 4.5 s to render, so the looks arrive
  one by one.
- Words in the request trigger the states a real AI will cause. `[fail choosing]`, `[fail safe]`,
  `[fail bolder]` and `[fail adventurous]` reject the first call with a given `jobId` and work on
  the next one. `[slow]` makes choosing and each render take 30 s, to try leaving or reloading
  halfway.

## Data on the device

Nothing leaves the device in this version. Two stores, both on web and iOS:

`src/records/recordStore.ts` keeps one JSON record under each `localStorage` key
(`<entity key>/<id>`). `expo-sqlite/localStorage/install` gives iOS the same API. It reads and
writes synchronously, so changes to one record from three renders can't overwrite each other.

```ts
/** The plain fields of an Entity: what is written, without the class's methods. */
export type RecordOf<E extends Entity> = Omit<E, keyof Entity>;
export interface RecordStore<E extends Entity & { readonly id: string }> {
  readonly entity: EntityClass<E>;
  get(id: string): RecordOf<E> | undefined;
  all(): RecordOf<E>[];
  put(record: RecordOf<E>): void;
  /** Throws when there is no such record. */
  update(id: string, change: (record: RecordOf<E>) => RecordOf<E>): RecordOf<E>;
  /** Calls back after every write. Returns the unsubscribe function. */
  subscribe(listener: (record: RecordOf<E>) => void): () => void;
}
export type EntityClass<E extends Entity> = typeof Entity & (new () => E);
export function recordStore<E extends Entity & { readonly id: string }>(
  entity: EntityClass<E>,
): RecordStore<E>;
```

`src/photos/photoStore.ts` and `photoStore.web.ts` keep picture files: Expo's document folder on
iOS, IndexedDB on web (`expo-file-system` has no web version): database `my-lookbook`, object store
`photos`, the id as key and a `Blob` as value, so a browser check can put photos in.
`src/photos/photo.ts` (already in the repository) has the `PhotoUri` and `PhotoId` types.

```ts
/** Copies the picture in, so the original may disappear. */
export function savePhoto(from: PhotoUri): Promise<PhotoId>;
/** Rejects when there is no such photo. On web, one object URL per photo, kept for the session. */
export function locatePhoto(id: PhotoId): Promise<PhotoUri>;
```

New ids come from `uuid.v4()`, exported by `expo`: `crypto.randomUUID` works on web and in tests but
not on iOS.

Photos are written once and records are never deleted. So everything a look points to stays
readable, even when a new video is filmed while it renders. "Delete everything" comes with the App
Store version.

### Records

Each is a Data Client `Entity` class. Each sets `static key` to the name below as a string: the
default is the class's name, which changes with every web build and would lose the data. Fields:

```ts
// src/person/person.ts: one record, id 'me'
Person { id: 'me'; stillIds: readonly PhotoId[]; filmedAt: number }

// src/closet/garment.ts
Garment {
  id: string;
  photoId: PhotoId;
  addedAt: number;
  reading: { status: 'waiting' } | { status: 'read'; description: GarmentDescription } | { status: 'failed' };
}

// src/looks/lookRequest.ts
LookRequest {
  id: string;
  askedAt: number;
  idea: { words: string; photoId: PhotoId | null };
  outfits:
    | { status: 'choosing' }
    | { status: 'failed' }
    | { status: 'chosen'; looks: Readonly<Record<Mood, Look>> };
  /** The look the person chose; null until then. */
  savedMood: Mood | null;
}
Look { // a plain object inside the request
  outfit: Outfit;
  picture: { status: 'developing' } | { status: 'ready'; photoId: PhotoId } | { status: 'failed' };
}
```

There is no "setup finished" flag and no lookbook list: both follow from these records. The lookbook
is every request with a `savedMood`, newest first.

### Reading it in React

Each store sits beside its Entity. Screens read records only with these hooks, which wrap
`useQuery`:

| Module                     | Exports                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/person/person.ts`     | `Person`, `personStore`, `usePerson(): Person \| undefined`                                                     |
| `src/closet/garment.ts`    | `Garment`, `garmentStore`, `useCloset(): readonly Garment[]`, oldest first                                      |
| `src/looks/lookRequest.ts` | `LookRequest`, `lookRequestStore`, `useLookRequest(id)`, `useLookbook()`, newest first, `requestTitle(request)` |

`useQuery` returns `undefined` for a list with nothing in it; the two list hooks return `[]`
instead. `requestTitle` is the request's words, or "From a picture" when there are none.

`src/deviceData/` connects the stores to Data Client:

- `getDeviceData`, an `Endpoint` that never expires, returns every record on the first read. It
  reads the stores before any `await`, so no write falls between the read and the answer.
- `RecordsManager`, a Data Client Manager, subscribes to the three stores in `init()` and passes
  each written record to `controller.set()`.
- `DeviceDataProvider` is `DataProvider` with `RecordsManager`, then `ResumeLooksManager` (from
  `src/looks/`, its `init()` calls `resumeLooks()`), then the default managers, and
  `new GCPolicy({ expiresAt: () => Infinity })`. The default policy forgets entities no screen has
  shown for two minutes, and lists come back with items missing.
- `DeviceData` draws nothing until the page is hydrated (`useSyncExternalStore`, as in
  `src/theme/useScheme.ts`), then its children in its own `AsyncBoundary`, below a component that
  calls `useSuspense(getDeviceData)`. The boundary must be inside: the nearest one above is the
  whole app's. The stack's `screenLayout` wraps every screen in it, so no screen checks for "not
  loaded yet" and the pre-rendered page reads nothing from the device.

`src/photos/StoredPhoto.tsx` draws a photo by id: `<StoredPhoto id style accessibilityLabel />`. It
reads `locatePhoto` through a Data Client `Endpoint` and shows an empty frame until it arrives.

## Work in the background

`src/person/savePerson.ts`: `savePerson(stills: readonly PhotoUri[]): Promise<void>`. Rejects an
empty list, which would make every look fail.

`src/closet/readGarments.ts`:

- `addGarment(photo: PhotoUri, addedAt: number): Promise<void>` saves it and starts reading it.
  `src/closet/adding.ts` calls it for each picked photo as that one is ready, and keeps the progress.
- `readGarments(): Promise<void>` has the AI describe every garment that is `waiting` or `failed`,
  and settles when all are done. A garment that can't be read becomes `failed`. The next request
  tries it again. Until it works, looks leave it out, and My closet marks it.

`src/looks/looks.ts`:

- `askForLooks(idea: Idea): Promise<string>` saves the idea's picture and the request, starts the
  work, and returns the request's id.
- `retryOutfits(requestId)` and `retryLook(requestId, mood)` set a failed step back to pending and
  start the work.
- `saveLook(requestId, mood)` sets `savedMood`; throws when that look has no picture.
- `resumeLooks()` starts the work left in every request.

All of them go through one function, `startPendingWork(requestId)`, which reads the record and
starts what is pending: `choosing` chooses outfits, and each `developing` look renders. The record
is the only state, so a retry, a relaunch and a first run are the same code. `src/looks/looks.ts`
rejects an outfit that is empty or names a garment not in the closet, whichever AI chose it. With no
garment read, choosing fails.

`src/jobs/singleFlight.ts` exports `singleFlight(key, run)`: while `run` is going for a key, another
call gets the same promise. Reading a garment, choosing and rendering each use it. After a relaunch
the `jobId` does the same for a real provider.

When a step rejects, the record becomes `failed` and the error goes to `console.error`. The screen
offers "Try again"; nothing retries by itself.

## Camera and photo library

`src/capture/capture.ts`:

```ts
export type Captured =
  /** `unreadable` counts files this device can't open, such as a damaged photo. */
  | { readonly status: 'taken'; readonly photos: readonly PhotoUri[]; readonly unreadable: number }
  | { readonly status: 'canceled' }
  | { readonly status: 'blocked' }; // the person refused camera access
export function takePhoto(): Promise<Captured>;
export function choosePhoto(): Promise<Captured>;
/** For the closet: settles once they are picked, with a promise for each photo. */
export function pickPhotos(from: 'camera' | 'library'): Promise<PickedPhotos>;
/** Films up to 15 seconds and returns 8 evenly spaced stills. The video itself is not kept. */
export function filmPerson(): Promise<Captured>;
```

It uses the system camera and picker (`expo-image-picker`). On web, photos come from the browser's
file picker (`photoPicker.web.ts`), and photos are converted, HEIC included, in
workers of the page (`toPhoto.web.ts`).
Every photo comes out as a JPEG with a long side of at most 1280. Stills come from
`expo-video-thumbnails` on iOS and from a `<video>` and a canvas on web (`videoStills.web.ts`).

## Screens and routes

| Route             | Screen           | Leads to                                                                                                                                                       |
| ----------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`               | `AskScreen`      | no person: redirect to `/film`; no garments: redirect to `/clothes`; asked: push `/looks?request=`; Lookbook tag: push `/lookbook`; Closet tag: push `/closet` |
| `/film`           | `FilmScreen`     | filmed, or the back arrow: `goBack()`. In first setup that is `/`, which redirects to `/clothes`                                                               |
| `/clothes`        | `ClothesScreen`  | "That's my closet", disabled with no garments: replace with `/`; back arrow: push `/film`                                                                      |
| `/looks?request=` | `PickScreen`     | "Choose this one": replace with `/saved?request=`                                                                                                              |
| `/saved?request=` | `SavedScreen`    | "Ask for another": `dismissTo('/')`; "See my lookbook": push `/lookbook`                                                                                       |
| `/lookbook`       | `LookbookScreen` | "Ask for a new look": `dismissTo('/')`                                                                                                                         |
| `/closet`         | `ClosetScreen`   | "Change": push `/film`                                                                                                                                         |

`/looks` and `/saved` redirect to `/` when the request doesn't exist, `/saved` also when it has no
saved look. The back arrow goes back, or to `/` when there is nothing to go back to, as after a
reload: `goBack()` in `src/navigation/goBack.ts`.

States the approved drawings leave out, built from the approved pieces:

- Waiting: a print with an empty frame and "Developing". "Choose this one" is disabled until the
  selected look has its picture.
- Failure: the print, or the whole screen when choosing failed, has a "Try again" tag.
- A refused camera, an unreadable file: a `Notice` that says what to do.
- Adding clothes: "Add more" and "Add clothes" open a sheet with the Camera and Photos tags from the
  ask screen.
- Empty lookbook: "Nothing saved yet" above the main button.
- Film: the system camera films, so the print shows the current first still, or a camera icon before
  there is one. The back arrow shows once there is a person.
- A picture on the ask screen: a small print in the card, with a remove button. A new one replaces
  it. "Show me 3 looks" is disabled with neither words nor a picture. The text box stays visible
  above the keyboard.
- A garment that can't be read: a warning icon on its print, with a tooltip that says looks leave it
  out.

## UI pieces

`src/ui/`, drawn from the approved plan. Each reads the scheme and theme itself.

```ts
<Screen title? intro? onBack? footer?>        // wash, grain, safe areas, scrolling; title is text or a Wordmark; footer holds the main button
<Print tilt? tape? selected? label?>          // the white frame; children fill the picture area
<Tag label icon?: IconName tone="pink"|"white" onPress disabled? accessibilityLabel? />
<BrushButton label onPress disabled? />
<StitchedPaper tape?>                         // torn, stitched card
<Wordmark />                                  // the "My Lookbook" lettering
<Figure />                                    // the sketch of the woman
<Icon name size? />                           // camera, photos, remove, back, closet, lookbook, heart, warning
<Notice>                                      // short message on stitched paper, read out when it appears
```

The torn and brushed edges are exported as images, because react-native-svg on iOS has no turbulence
or displacement filter.

## Checks

- Unit tests run as iOS, with a memory stand-in for `localStorage` (`jest.setup.ts`). They test a
  `.web.ts` file by importing it by its full name, with `fake-indexeddb/auto` for IndexedDB.
- What needs a real canvas or `<video>` is checked in the browser. Videos for checks are WebM:
  Chromium builds differ in which other formats they open.
- The placeholder makes the whole flow testable in Playwright: upload a video and photos, ask, watch
  three looks arrive, retry a failed one, save, reload, and find it in the lookbook.
- Untested until there is an iPhone: the native camera, `expo-video-thumbnails`, `expo-file-system`,
  and what happens to a render when iOS suspends the app.

## Pieces

Work already in the repository when this plan merges: the libraries, permission texts, the
`localStorage` stand-in for tests, `src/ai/contract.ts` and `src/photos/photo.ts`.

```mermaid
graph LR
  brand --> ui-kit
  art --> ui-kit
  shell --> jobs
  photos --> jobs
  ai --> jobs
  ui-kit --> film & clothes & ask & pick & lookbook
  jobs --> film & clothes & ask & pick
  shell & photos --> lookbook
  capture --> film & clothes & ask
  film & clothes & ask & pick & lookbook --> flow-check
  ask --> fix-ask
  pick & fix-ask --> fix-pick
  film & clothes & fix-pick --> fix-closet
```

| Order | Can run at the same time                           |
| ----- | -------------------------------------------------- |
| 1     | `brand`, `art`, `shell`, `photos`, `capture`, `ai` |
| 2     | `ui-kit`, `jobs`                                   |
| 3     | `film`, `clothes`, `ask`, `pick`, `lookbook`       |
| 4     | `flow-check`                                       |
| Held  | `fix-ask`, `fix-pick`, `fix-closet`                |

The held pieces need the person's yes to the "Proposed fixes" in the UI design plan. Each may change
`e2e/`, and then waits for the person to merge. Merging this plan is not that yes.

For every piece:

- It changes only the files it owns, unless its text names another. A fault in a merged piece's file
  is fixed in the pull request that needs it, with the smallest change, under `Plan deviations:`.
  Before changing an interface this way, tell the coordinator, so the pieces under way hear of it.
- It stays out of files that wait for the person, so it can land by itself: `AGENTS.md`, `e2e/`,
  `playwright.config.ts`, `jest.setup.ts`, `package.json` scripts. A trap worth writing down goes in
  a code comment and to the coordinator; `flow-check` adds those to `AGENTS.md`.
- "In a browser" below means a script or a temporary route that is not committed.
- `art`, `ui-kit`, `photos`, `capture` and `ai` show nothing in the app yet. Their pull requests say
  so, and that their checks are the way to use them.
- Done means its own check below passes, and every check in `AGENTS.md`.
- A piece with a screen shows it in the pull request at 393x852, light and dark, with real content:
  records and photos put into the browser's storage by the script that takes the pictures.

### Piece brand: Colors and fonts

- Owns: `src/brand/brand.ts`, `src/brand/tile.ts`, `src/theme/`, `scripts/draw-icons.ts`, the icon
  PNGs, the font entries in `app.config.ts`. `webFonts` keeps its name and shape, so
  `src/app/_layout.tsx` doesn't change. `src/brand/Logo.tsx` belongs to `shell`, which deletes it:
  if it is still there, change only its font reference.
- Depends on: nothing.
- Colors: every role in the UI plan's table, light and dark, in OKLCH, by the names `ground`,
  `text`, `headline`, `textSecondary`, `surface` (paper card), `brush`, `onBrush`, `tag`,
  `tagStitch`, `cardStitch`, `accent`, `selected`, plus `danger` and `success`. `print` and
  `whiteTag` are the same in both schemes, as is `onPaper`, the text on prints and on both kinds of
  tag.
- Fonts: `brandFonts.script` (Vujahday Script 400) and `brandFonts.text` (Figtree 400 to 700)
  replace `brandFont`. iOS links both at build time and web loads both. In the theme, Silk's `sans`
  is Figtree, and `serif` and the heading styles are Vujahday Script. Remove Inter.
- The app icon stays a placeholder with the new colors.
- Done: a test compares each color with the table's hex, and checks 4.5:1 or more for `text` and
  `textSecondary` on `ground` and `surface`, `onBrush` on `brush`, and `onPaper` on `tag`,
  `whiteTag` and `print`; after `yarn check:native`, `ios/` lists both fonts.

### Piece art: Artwork as image files

- Owns: `assets/ui/`, `scripts/draw-ui-art.ts`.
- Depends on: nothing.
- Copies the wash, grain, sketch and lettering from the UI plan's `art/`. Exports from its generator
  the shapes that need filters: the brush stroke, the back arrow's brush, stitched torn paper, the
  leopard tape and tag parts. Sharp at 3x. A shape whose color changes with the scheme is one white
  image to tint. Paper and brush stretch to other widths and heights without smearing their edges,
  on iOS and web.
- `assets/ui/index.ts` exports every image with its size, its fixed edges when it stretches, and
  whether it is tinted. `ui-kit` imports only from it.
- The script runs with `yarn tsx scripts/draw-ui-art.ts`.
- The sample photos of the woman and the clothes stay out.
- Done: a contact sheet in the pull request beside the same parts of the approved screens; all of
  `assets/ui/` under 1.5 MB.

### Piece shell: Records, Data Client and empty routes

- Owns: `src/records/`, `src/deviceData/`, `src/person/person.ts`, `src/closet/garment.ts`,
  `src/looks/lookRequest.ts`, `src/navigation/`, `src/app/`. Removes `src/home/` and
  `src/brand/Logo.tsx`.
- Depends on: nothing.
- Builds "Data on the device" except photos and `ResumeLooksManager`, plus every route in "Screens
  and routes" with a stand-in screen that shows its name and a count from its hook ("ClosetScreen: 2
  garments"). Each stand-in is at its final path and name (`src/closet/ClosetScreen.tsx`), so later
  pieces replace files and touch no route. The stand-in `AskScreen` already has the redirects to
  `/film` and `/clothes`, because the other screens rely on them.
- Done: tests show that a record written outside React appears in a mounted screen, that two updates
  of one request both survive, that a list keeps its items after the cache clean-up runs with the
  screen unmounted, that empty lists are `[]`, and that `/` redirects as the routes table says. In
  the exported site, records put into the browser's storage are counted after a reload, and every
  route opens without a page error.
- Exports `renderScreen(element)` from `src/testing/renderScreen.tsx` for later tests: the device
  data, theme, safe area and router around one screen. Owns `src/testing/`.

### Piece photos: Picture files

- Owns: `src/photos/`, except `photo.ts` stays as it is.
- Depends on: nothing.
- Builds `savePhoto`, `locatePhoto` and `StoredPhoto`. `savePhoto` takes every form `PhotoUri`
  allows.
- Done: tests for the iOS and the web version save, find again after a fresh start, and reject an
  unknown id.

### Piece capture: Camera, library and video stills

- Owns: `src/capture/`.
- Depends on: nothing.
- Builds "Camera and photo library". `duration` from the picker is in seconds on web and
  milliseconds on iOS.
- Exports `captureNotice(captured: Captured): string | null` from the same file: the words for a
  refused camera or unreadable files, null when all went well. Film, clothes and ask show it.
- Commits `src/capture/fixtures/turn.webm`, a few seconds made with `ffmpeg`. One recorded in the
  browser has no length in it, which breaks evenly spaced stills.
- Done: tests with a mocked picker for taken, canceled, blocked, and some files unreadable. In a
  browser, a WebM video gives 8 different stills, and a large photo comes out at 1280.

### Piece ai: The placeholder AI

- Owns: `src/ai/`; `contract.ts` stays as it is.
- Depends on: nothing.
- Builds `ai.ts` and "The placeholder". `src/ai/contractTests.ts` exports `testDescribeGarment`,
  `testChooseOutfits` and `testRenderLook`: each takes an implementation and checks it against the
  contract, so the real AI runs the same tests.
- Done: the placeholder passes them; tests for each trigger word; a picture of one rendered look
  from the browser.

### Piece ui-kit: The approved look as components

- Owns: `src/ui/`.
- Depends on: `brand`, `art`.
- `Icon` draws the generator's icons with react-native-svg, plus a warning sign.
- Builds "UI pieces", for the sizes and tilts in the UI plan's generator. Touch targets are 44
  points or more, tilted and picture-only controls have spoken labels, and pressing springs. Labels
  may wrap or shrink but never leave their shape at the largest text size.
- Done: pictures of each component in each state, light and dark, beside the same part of the
  approved screens; tests that disabled buttons don't press and that `Notice` is announced.

### Piece jobs: Saving, asking, retrying

- Owns: `src/jobs/`, `src/person/savePerson.ts`, `src/closet/readGarments.ts`, `src/looks/looks.ts`,
  `src/looks/ResumeLooksManager.ts`; adds that Manager in `src/deviceData/`.
- Depends on: `shell`, `photos`, `ai`.
- Builds "Work in the background".
- Done: tests with stand-in AI functions (for a relaunch, `jest.resetModules()` keeps the records):
  three looks arrive in any order and all are kept; one fails and a retry renders only that one,
  with the same `jobId`; choosing fails and works on retry; one garment can't be read and the others
  are used; an outfit naming an unknown garment fails; two calls at once ask the AI once; a relaunch
  with one look developing finishes it.

### Piece film: Film yourself

- Owns: `src/person/FilmScreen.tsx`.
- Depends on: `ui-kit`, `jobs`, `capture`.
- Done: tests for first setup, "Change", canceled, blocked and unreadable; in a browser, choosing a
  video ends on `/clothes`.

### Piece clothes: Add your clothes, and My closet

- Owns: `src/closet/ClothesScreen.tsx`, `src/closet/ClosetScreen.tsx`, and the garment grid and
  add-clothes sheet they share, in `src/closet/`.
- Depends on: `ui-kit`, `jobs`, `capture`.
- Done: tests for "That's my closet" disabled with no garments, adding several, some unreadable, and
  the mark on a garment that can't be read; in a browser, 1 and 24 garments fit.

### Piece ask: The ask screen

- Owns: `src/looks/AskScreen.tsx`.
- Depends on: `ui-kit`, `jobs`, `capture`.
- Keeps the stand-in's redirects to `/film` and `/clothes`.
- Done: tests for both redirects, for words only, a picture only and neither, and for removing the
  picture; in a browser, asking opens `/looks` with the new request.

### Piece pick: Pick your look, and Saved

- Owns: `src/looks/PickScreen.tsx`, `src/looks/SavedScreen.tsx`.
- Depends on: `ui-kit`, `jobs`.
- Opens on the safe look; a tap on a small print makes it the large one.
- Done: tests for waiting, one ready, one failed and retried, choosing failed and retried, and an
  unknown request; in a browser, reloading halfway through `[slow]` still ends with three looks.

### Piece lookbook: My Lookbook

- Owns: `src/looks/LookbookScreen.tsx`.
- Depends on: `ui-kit`, `shell`, `photos`.
- Prints in two columns, each labeled with `requestTitle`, with the sketch in the last free place as
  drawn. Opening one look is not drawn and not in this version.
- Done: tests for the empty lookbook and newest first; in a browser, 1, 3 and 30 looks and a long
  title fit.

### Piece flow-check: The whole flow in the browser

- Owns: `e2e/`, `playwright.config.ts`, and the lines about the AI contract, records and photos in
  `AGENTS.md`. All of them wait for the person to merge.
- Depends on: `film`, `clothes`, `ask`, `pick`, `lookbook`.
- Adds one Playwright test, run at every size in `playwright.config.ts`, against the placeholder:
  film with `turn.webm`, add six photos, ask with `[fail bolder]`, see two prints fill and one offer
  "Try again", retry it, save, reload, find the look in the lookbook, add a garment in My closet. At
  every step it runs the layout check that `e2e/layout.spec.ts` runs on the empty pages.
- Done: it passes five times in a row, and in CI.

### Piece fix-ask: Typing above the keyboard (held)

- Owns: `src/looks/AskScreen.tsx`.
- Depends on: `ask`, the person's yes.
- The ask card and "Show me 3 looks" both move above the keyboard, as drawn.
- Done: a picture at the height an open keyboard leaves. Real keyboard movement stays untested on
  iOS.

### Piece fix-pick: Waiting, and pieces used (held)

- Owns: `src/looks/PickScreen.tsx`, `src/ai/`, `src/looks/looks.ts`, `src/looks/AskScreen.tsx` for
  the way back.
- Depends on: `pick`, `fix-ask`, the person's yes.
- Developing prints and their words, "From your closet", the "3 new looks" tag, and leopard tape on
  the selected print, as drawn. `Outfit` gains `missingPiece: string | null` for the "No jacket to
  match yet" note. "We save them if you leave" needs a way back to those looks, which is not drawn:
  show the person one before building it.
- Done: tests for each state and for a request saved before `missingPiece` existed.

### Piece fix-closet: Filming tip, missing kinds, retake and remove (held)

- Owns: `src/person/FilmScreen.tsx`, `src/closet/`, `src/looks/looks.ts`.
- Depends on: `film`, `clothes`, `fix-pick`, the person's yes.
- The filming tip, the "No shoes yet" note, and Retake or Remove on a garment. `Garment` gains
  `removedAt: number | null`, and `useCloset` leaves removed ones out, so older looks still show
  their pieces. Retake adds a new garment with the old `addedAt` and removes the old one.
- Done: tests that a removed garment is never offered to the AI again, and that a look made with it
  still shows it.
