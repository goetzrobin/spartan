# Verification loop

Every change to a component should prove itself: the tests for that component run in a real
browser against a page in the docs app, and the run leaves behind a video and screenshot of each
test plus its accessibility results. A reviewer reads that proof.

The tests were Cypress tests run against Storybook. All of them now run here, and Cypress and
Storybook are gone. The stories in `apps/ui-stories/stories` remain as the source of the test pages,
in our own format (`apps/ui-stories/README.md`).

## One command

```sh
pnpm verify popover          # one or more components
pnpm verify --affected       # whatever your changes can affect, compared with origin/main
pnpm verify --all
pnpm verify popover -- --headed --workers=1    # anything after -- goes to Playwright
```

It checks that the generated files match their sources, runs the Playwright tests, and writes
the proof to `dist/.playwright/ui-e2e/proof/` (`index.html` to look at, `proof.md` for a comment).
The docs dev server is started for you, or reused if `TEST_PAGES=1 pnpm nx serve app` is already running.
`node tools/verify/proof.mjs --results <run.json> --baseline <base.json>` puts each test next to
the same test run on the base commit and says what changed.

The tables give accessibility violations per change detection mode: "28 in each mode, on 24 pages" is 28 violations that both
the zone.js and the zoneless run found, not 56. When the runs differ, each has its own
count. A page or test that one of the runs did not check is counted at the end. The other columns add both runs.

## Frame sheets: read a recording frame by frame

A final screenshot shows where a test ended, and a video has to be watched. A frame sheet is the
recording laid out as numbered frames in one picture, so a person or an agent can see what happened
in between (an animation, a flash of the wrong state, a jump when a font arrives) and point at it:
"frame 23". Every tile is labelled with its frame number and its time in milliseconds. A frame
that looks like the last one shown is left off, so a gap in the numbers means nothing moved.

```sh
pnpm verify dialog-next
node tools/verify/framesheet.mjs "closes on a backdrop press"   # text from a test's name
node tools/verify/framesheet.mjs path/to/video.webm -c 8 -r 3 --all
```

The proof has them too. `proof/index.html` shows the sheets of each test above its video: for
every test when at most 150 ran, and otherwise for the failed tests and the ones that differ from
the base run. `VERIFY_SHEETS=all`, `changed` or `none` (or `proof.mjs --sheets <mode>`) overrides
that. With `--baseline`, the sheets of the base run sit next to the ones of this run. The PR
comment shows the first sheet of a failed or changed test in place of the animated picture, and
the proof pages show all of them. Sheets need `ffmpeg` on the `PATH`; without it the proof is
written without them.

When you check a change that moves or animates, read the sheets, do not judge it from the last
screenshot.

`pnpm verify --all --build` tests the production build instead. It builds the browser bundle once
(`VERIFY_BUILD=1 nx build app`, which leaves out the prerendered docs pages) and serves it as plain
files with `tools/verify/serve.mjs`. Nothing is compiled while the tests run, so a selection of any
size runs in one go, and the tests see the code users get. Use the dev server while working on a
component and the build in CI.
`pnpm verify --all --prebuilt` does the same with a build already in `dist/apps/app/analog/public`.

The test pages a hydration spec (`*.hydration.spec.ts`) visits are prerendered by the server
bundle in that build, so the browser hydrates real server HTML there, as on the public site. The
build finds them as `'/test/<component>/<story>'` string literals in those specs; every other test
page is rendered in the browser.

Add `--zoneless` to build and test the pages without zone.js. The build then leaves out the
`zone.js` import and starts the app with `provideZonelessChangeDetection()`, and the tests run as
the `zoneless` Playwright project, so their results and screenshots stay apart from the zone.js
run. With `--prebuilt`, the build must have been made with `VERIFY_ZONELESS=1`; a check in
`_pages` fails otherwise. Tests that are known to fail without zone.js are listed with the reason in
`apps/ui-e2e/zoneless-known.json` and run as `test.fail`. CI tests both builds. For the dev
server, use `TEST_PAGES=1 VERIFY_ZONELESS=1 pnpm dev`.

Against the dev server, a large selection runs in groups of at most 60 test pages, each with a fresh dev server, because
the server keeps every page it has built in memory. The results are joined into one proof. Set
`VERIFY_MAX_PAGES` to change the group size.
First-time setup: `pnpm exec playwright install chromium ffmpeg`.
Where Playwright's own browser cannot be downloaded, set `PW_CHANNEL=chrome` to use an installed Chrome.

## Where things live

| What                           | Where                                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------------- |
| Test pages (generated)         | `apps/app/src/test-pages/pages/test/<component>/` served at `/test/<component>/<story>` |
| Tests                          | `apps/ui-e2e/src/<component>/`                                                          |
| Test helpers                   | `apps/ui-e2e/src/support/`                                                              |
| Stories turned into test pages | `apps/ui-e2e/story-report.json`                                                         |
| CI (called by `ci.yml`)        | `.github/workflows/verify.yml`                                                          |

The test pages are not part of the public site. `apps/app/vite.config.ts` adds their folder to
Analog's pages (`additionalPagesDirs`) only when `VERIFY_BUILD` or `TEST_PAGES` is set, so
`pnpm nx build app` leaves them out and the `build` job in `.github/workflows/ci.yml` fails if they
show up in it. The folder has a `pages` segment because Analog takes a page's route from the
part of its path after `/pages/`. Playwright sets `TEST_PAGES=1` when it starts the dev server. A dev server you start
yourself serves them only with `TEST_PAGES=1 pnpm nx serve app`; open `/test` there for a list of
every test page.

## Test pages come from the stories

```sh
node tools/verify/story-to-test-pages.mjs tabs       # stories  -> test pages
pnpm verify tabs
```

The tool reads the story files and never runs them. `Story<T>` and `defineStories` in
`apps/ui-stories/src/story.ts` type them, and the lint rule `@nx/workspace-story-format` keeps each
file in the shape the tool reads (`pnpm nx lint ui-stories` type checks and lints them).

The tool does not guess. A story it does not fully understand is left out and listed in the report
with the reason. It needs either a small change to the story so it fits a shape the tool handles,
or a new shape taught to the tool (`tools/verify/lib/story-parse.mjs`) and the lint rule.

Do not edit generated test pages. `pnpm verify` fails when they differ from what the tool produces.
`node tools/verify/story-to-test-pages.mjs --all --check` exits 1 if anything would change.

A story that is broken as written and that no test uses can be left out, with the reason, in
`apps/ui-e2e/story-skip.json`.

Tests are written by hand in `apps/ui-e2e/src/<component>/`.

## What the test pages keep the same

- **Story ids.** `export const NearViewportEdge` in a file titled `Popover` is
  `popover--near-viewport-edge`, as it was in Storybook, and `/test/popover/near-viewport-edge` here.
- **Args in the address bar.** `?args=disabled:true;value:apple` works on a test page as it
  did in Storybook.
- **`argsToTemplate`.** It binds every arg that has a value, as Storybook's did.
- **Text queries.** Testing Library's `findByText` matches an element's own text. The
  tests use `byText`, which does the same. Playwright's `getByText` matches differently.
- **Forced clicks.** `forceClick` fires the click events on the element itself, wherever it is.

## Only what a change can affect

`brain` and `helm` are one Nx project each, so Nx cannot tell a popover change from a tabs
change. `tools/verify/lib/affected.mjs` follows imports from each component's test pages into the
libraries and selects the components a changed file reaches. Changes to shared test setup select
everything.

```sh
pnpm verify --affected --list     # show the selection and the reason for each component
```

## Tests for the tools

```sh
node --test "tools/verify/__tests__/**/*.test.mjs"
```
