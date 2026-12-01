# Four-way popover comparison

Runs the 55 tests in `apps/ui-e2e/src/compare/compare.spec.ts` against popover-next (brn), the UI SDK
(ui), ng-primitives (ngp) and Base UI (base). `catalogue.md` next to the spec lists where each test
came from.

## Setup, once

```sh
pnpm i --ignore-scripts
node tools/compare-link.mjs node_modules/@ui-sdk/angular/dist node_modules/ng-primitives/fesm2022
pnpm exec playwright install chromium
```

The UI SDK and ng-primitives ship in Angular's partial format, which our Vite build doesn't link,
so the second line links them in place. Run it again after every `pnpm i`.

Base UI is a separate React page, built in its own folder outside the repo:

```sh
mkdir -p /tmp/compare-baseui
cp -r tools/compare/index.html tools/compare/package.json tools/compare/vite.config.js /tmp/compare-baseui
cp -r tools/compare/baseui-src /tmp/compare-baseui/src
(cd /tmp/compare-baseui && npm i --ignore-scripts && npx vite build)
```

## Run

```sh
VERIFY_BUILD=1 pnpm nx build app --skip-nx-cache
cp -r /tmp/compare-baseui/dist dist/apps/app/client/compare-base
node tools/verify/verify.mjs popover-next popover --pages compare --prebuilt
```

Base UI is copied into the app build because the e2e setup blocks other origins. The report is in
`dist/.playwright/ui-e2e/report`.

To look at the pages by hand, run `pnpm dev` and open `/test/compare/brn`, `/test/compare/ui` and
`/test/compare/ngp`. Base UI is only served from the production build, at `/compare-base/`.
