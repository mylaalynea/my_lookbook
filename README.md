<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.png">
    <img src="docs/brand/logo-light.png" alt="" width="96">
  </picture>
  <br>
  My Lookbook
</h1>

An app for choosing how to style yourself: quick and easy each day, with room for maximal creative
expression. It is built for iOS and checked on the web, because there is no Mac to build it on yet.

Web: https://ntucker.github.io/my_lookbook/

The colors and logo are placeholders.

## Run it locally

You need Node 22 or newer. Yarn comes through Corepack.

```sh
corepack enable
yarn install
yarn web          # dev server in the browser
yarn ios          # builds and opens the iOS app (needs a Mac with Xcode)
```

Run the checks CI runs:

```sh
yarn check                            # format, lint, typecheck, unit tests
yarn playwright install chromium      # once, before the first layout check
yarn export:web && yarn test:layout   # build the static site, then check its layout at phone sizes
yarn check:native                     # generate the Xcode project and bundle the code for iOS
```

`yarn check:native` runs on Linux. It doesn't compile the app, so it can't show that the app runs on
a phone.

With an iPhone, you can try the app itself without a Mac: install
[Expo Go](https://apps.apple.com/app/id982107779), run `yarn start`, and scan the QR code with the
phone's camera. Expo Go can't show the app's own icon, splash screen or built-in fonts, or run native
code that isn't part of Expo Go.

To see the site as GitHub Pages serves it, run `yarn export:web` and then `npx expo serve`.

## Web deploys

Every push to `main` publishes the site to the `gh-pages` branch, and every pull request gets its own
preview, linked in a comment. GitHub Pages must serve that branch: in the repository's settings,
under Pages, choose "Deploy from a branch", then `gh-pages` and `/ (root)`.

<!-- factory: Contributing with Claude (process updates merge here; keep both markers) -->

## Contributing with Claude

Agents in a Claude project on claude.ai can take a change to this repository from idea to merged pull request: you ask for it in the project chat, and a worker opens the pull request, reviews it, and merges it once the checks and reviews pass.

[Contributing with Claude](docs/contributing-with-claude.md) shows how to set up a project and work in it.
<!-- /factory: Contributing with Claude -->
