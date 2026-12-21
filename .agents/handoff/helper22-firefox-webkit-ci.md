# Handoff: helper22, Firefox and WebKit in CI

Branch `claude/helper22-firefox-webkit-ci`, head e88a93c00 (pushed). Main last merged: 90e1ae8d (#158).
Goal: the 2.x suites run green in Firefox and WebKit in CI (owner decision "yes please"). The brief's
forbidden list still holds: no skips, retries, raised timeouts, loosened assertions or baseline raises.

## State of the last pushes

- 8100b2d31: full check list green locally. CI `unit` (Chromium) and `ratchet` pass again; only the
  Firefox/WebKit unit and verify jobs fail (known reds below).
- 413bd09ac, 79a489de4, e88a93c00: pushed under a usage cut-off. Each passes its spec file in Chromium, Firefox
  and WebKit, with a mutation proof in the commit body; eslint, format:check and commitlint are clean. The FULL
  check list (typecheck, ratchet, parity, tools tests) did NOT finish on them: run it first.

## Done this session (commit bodies have before/after and mutation proofs)

- f64f1f403 chore(cli): restores 16 CLI helm templates that ef7c9cb84 (questionnaire) reordered by accident.
  This was the CI unit and ratchet failure. If ef7c9cb84 is cherry-picked anywhere, take f64f1f403 with it.
- 282ab8cc3 test(drawer): stamped touch times in the swipe-area helper (drw-92 WK; explains drw-91/95).
- db3c9fe02 test: toast-next swipe-down drag kept inside the viewport (Firefox off-viewport clientY).
- 2d42455f1 + 8c70b82ca: tabs held-paginator drag through `brnMouse` (Playwright mouse; command defined in
  libs/brain/vite.config.mts, type in src/test-setup.ts). Reusable for other CDP-mouse tests.
- 10a1c3b67 fix(scroll-area): REAL BUG. The stylesheet was never server-rendered, because Angular's server DOM
  returns undefined, not null, from querySelector. Fixed with querySelectorAll(...).length > 0.
- ae6fcb5f2 test(scroll-area): sa-4..sa-8 ported, WebKit-only as upstream (proposal 10). Parity 97 -> 102.
- 8100b2d31 docs: PARITY.md roadmap text.
- 413bd09ac / 79a489de4 test(button): ngbtn-25 / ngbtn-57 press Tab instead of Shift (see "Engine facts").
- e88a93c00 test(radio-group): the root focus-visible test uses a real Tab (vitest userEvent) instead of
  testing-library's synthetic user.tab().

Explicit-state reviews (fresh agents, diff only): 282ab8cc3 "explicit-state: pass", pass with notes;
2d42455f1+10a1c3b67+ae6fcb5f2 "explicit-state: pass", pass with notes. The finding about the PARITY.md text is
fixed in 8100b2d31; the rest are notes. 413bd09ac..e88a93c00 have NOT been reviewed yet.

## Engine facts measured (use them, don't re-derive)

- :focus-visible after an element was focused by a mouse click: Chromium counts any key as keyboard input;
  WebKit ignores modifier keys; Firefox counts only Tab. Only `{Tab}` is engine-neutral. Untrusted
  (testing-library) key events don't count in Firefox or WebKit.
- Firefox layout uses 1/60 px units: three flex panels in a 1000px group sum to 999.9999847 by
  getBoundingClientRect (Chromium: exactly 1000).
- WebKit: `element.labels` is a stale cache after the element's id changes (`label.control` is already right).
- Angular server DOM: querySelector with no match returns undefined.
- Playwright: CDP only in Chromium; outside it, touch can only tap, not move or multi-touch.

## Waiting for the lead or owner

1. Proposal 6 (superseded, see Decisions): tools/parity/parity.mjs has no "recorded difference" status that counts as done (only
   `breaking` and `shared`). The 11 toast placement traces need a tool change or real tests.
2. Proposal 8: toast-60 x4 (trusted CDP touch; upstream uses synthetic TouchA pointers) and sld-64 (upstream is
   Blink-only itself, SliderRoot.test.tsx:909) can't be made engine-neutral without changing their meaning.
   Listed for other helpers, not edited: dialog finger x5 (helper23), sel-153 (helper27), popover fade
   (helper23).
3. rrp-api-17 (FF): getSize().inPixels 99.9999984741211. Upstream measures with offsetWidth
   (calculateAvailableGroupSize.ts); switching brnMeasure to that fixed it, but rrp-32 then fails in all
   engines (integer sums jump between 999 and 1001 mid-drag). Reverted. It needs a design decision.
4. rdo-7 (WK): stale `labels`. Base UI sets a fallback aria-labelledby, which we don't (it is null). The choice
   is a test rewrite via label.control, or a product fallback like Base UI's.

## Open reds (CI run 50778056014 on 8100b2d31; artifacts downloadable)

- unit FF: old-tip-3, tt-32 (helper23), drw-223, sld-64, toast-60 x4, ngbtn-57*, ngbtn-25*, radio fv*,
  rrp-api-17, dialog x5. (* fixed by the last three commits)
- unit WK: ngmenu-226 (helper15, new), ng-2, tt-96 (helper23), drw-201, sld-64, toast-60 x4, sel-153,
  nav-101..104, rdo-7, radio fv*, ngbtn-25*, dialog x5.
- e2e FF: avatar av-5, checkbox ng-cb-24 and switch ng-sw-7 native form (E3 validation popup family),
  nav size-frames "switch back", popover 1.x #1781/#1866.
- e2e WK: avatar av-5, nav size-frames, popover hover x2, popover 1.x #1781/#1866, popover fade, sheet top
  slide (sheet-5/19/32).
- The FF nav click/Escape reds are gone since #156.
- Not reproduced / open bugs (keep their frames): the cold WK toast "second press ignored once" (frames
  124-144 of that run), drw-223 FF (reproduces locally), drw-201 WK, pc-4 WK.

## In progress when stopped: av-5 (avatar, unowned)

av-5 measures the first paint with the Element Timing API, which exists only in Chromium, so Firefox and WebKit
time out waiting for it. The patch below replaces it with sampling every animation frame for the first frame at
which the fallback is visible (same meaning, slightly stricter). It is UNTESTED: build the app
(`VERIFY_BUILD=1 pnpm nx build app --skip-nx-cache`, serve with `node tools/verify/serve.mjs --port 4300`), run it in
all three engines with TEST_BASE_URL, then prove a mutation (story delay 0 -> fails), one commit.

```diff
diff --git a/apps/ui-e2e/src/avatar-next/avatar-next.spec.ts b/apps/ui-e2e/src/avatar-next/avatar-next.spec.ts
index e8db4c20f..5a58ce2b4 100644
--- a/apps/ui-e2e/src/avatar-next/avatar-next.spec.ts
+++ b/apps/ui-e2e/src/avatar-next/avatar-next.spec.ts
@@ -55,22 +55,25 @@ test.describe('avatar-next', () => {
 	test('shows a delayed fallback only after its delay [av-5, ngav-9]', async ({ page }) => {
 		const DELAY_MS = 600;
 		const FRAME_SLACK_MS = 50;
-		// Element Timing reports when the browser first paints the fallback's text. A state the DOM
-		// passes through between two Angular passes is never painted, so it does not count.
+		// Every animation frame after the insertion checks whether the fallback is visible; the first frame
+		// that finds it visible is the first frame that paints its text. A state the DOM passes through
+		// between two Angular passes is never seen by a frame and never painted, so it does not count.
 		await page.addInitScript(() => {
 			const record: { inserted: number | null; painted: number | null } = { inserted: null, painted: null };
 			window.__fallback = record;
-			new PerformanceObserver((list) => {
-				for (const entry of list.getEntries()) {
-					record.painted ??= (entry as PerformanceEntry & { renderTime: number }).renderTime;
+			const sample = (fallback: HTMLElement) => (time: number) => {
+				if (fallback.isConnected && getComputedStyle(fallback).visibility === 'visible') {
+					record.painted = time;
+					return;
 				}
-			}).observe({ type: 'element', buffered: true });
+				requestAnimationFrame(sample(fallback));
+			};
 			const observer = new MutationObserver(() => {
 				const fallback = document.getElementById('fallback');
 				if (fallback === null) return;
 				record.inserted = performance.now();
-				fallback.setAttribute('elementtiming', 'fallback');
 				observer.disconnect();
+				requestAnimationFrame(sample(fallback));
 			});
 			observer.observe(document, { subtree: true, childList: true });
 		});
```

## Last fully gated sha

8100b2d31. Every pre-push check passed on its tree: lint, format:check, typecheck (12 projects), ratchet ok,
parity --all/--map, helm-baseline --check, fence 538/0, ratchet tests 86/0, eslint-rules 19 files/384 tests,
nx test tools 50 passed + 1 skipped, cli 74 files/1098 tests, commitlint. Chromium vitest: scroll-area-next
978 passed + 5 skipped (the WebKit-only file), tabs-next 2977, server project 101.
Head with this file: see `git log` (the commits after 8100b2d31 are partly gated, see above).
Main has moved since the last merge (90e1ae8d); merge the current main at the next gate.

## Decisions given (the owner's wording as relayed by the lead)

- Proposal 6, toast placement traces: owner "yes" to "A (recommended): recorded differences. They stay in the
  total, count as done, and appear in the release list." Lead's correction: no parity tool change. A recorded
  difference that counts as done is a TEST: the upstream title kept, the upstream scenario set up as far as it
  exists here, asserting what ours does, tagged with the id, with the difference and the upstream file:line in
  the note (pattern: button-traces.md:309, checkbox-next-traces.md:782), each with a fail proof. Traces whose
  scenario cannot be set up at all stay open, listed with the reason for the owner. NOT STARTED (the "BLOCKED"
  item above is superseded by this).
- Proposal 8: owner "yes" to "A (recommended): rewrite each so it tests the same thing in all three browsers,
  one commit each with before and after, assertions unchanged in meaning." Done: tabs (2d42455f1, accepted),
  button x2, radio x1.
- Proposal 10: owner "yes" to "A (recommended): port them with the same WebKit-only condition upstream uses,
  noted in the trace." Done: ae6fcb5f2.
- Proposal 13: owner "yes" to "they stay Chromium-only with the reason and upstream line recorded, and toast
  gains Base UI's simulated-touch test for all three browsers". To do, NOT STARTED:
  (1) one commit: sld-64, toast-60 x4 and the five dialog multi-finger tests (dlg-44..47 plus "closes on a tap
  with one finger, the case the tests below differ from") run in Chromium only under ONE shared, named
  condition (style of `describe.skipIf(server.browser !== ...)`), each noting the reason (Playwright produces
  real touch only in Chromium) and the upstream file:line, assertions unchanged, exactly these ten. In the
  dialog files touch only the condition and the note, and list the files (helper23's territory).
  (2) one commit: port Base UI's simulated-touch swipe test (ToastRoot.test.tsx:813-866, user.pointer with
  TouchA) so it runs in all three browsers, upstream assertions, with a mutation proof.
- Proposal 14 was decided B (initial focus on open stays immediate). helper23 reworks the focus unit: do not
  chase ng-2, tt-96, old-tip-3, tt-32 or the dialog focus reds.
- rrp-api-17: measure first and send the numbers plus what react-resizable-panels asserts at that point
  (file:line) before any change. No loosening.
- Routing: ngmenu-226 to helper15; ng-2/tt-96/old-tip-3/tt-32 to helper23; sel-153 low priority, helper27.
  Button, radio and nav are this branch's. For each fix, say whether it is a test fix (assertion meaning
  unchanged, before/after) or a library fix (failing-first test).
- Review note: the install-once DOM marker check in the scroll-area constructor goes in the PR body as open,
  with no change.

## Queue, in order

1. Run the full check list on the head, plus the explicit-state review of 413bd09ac..e88a93c00.
2. Merge the current main.
3. Proposal 13 (1) and (2).
4. av-5 (patch above).
5. Proposal 6 tests, with the list of traces that have nothing to set up.
6. nav-101..104 WK and the nav size-frames e2e; rdo-7 decision; rrp-api-17 numbers; sheet top slide WK;
   checkbox/switch native form FF; the open-bug list.

## Reading CI

- Unit: jobs `unit (<browser>, <machine>/3)` run two shards each; their junit is in the artifacts
  `unit-brain-junit-<browser>-<machine>` (files junit-<part>.xml). Download with
  `gh api repos/<owner>/<repo>/actions/runs/<run>/artifacts`, then `.../artifacts/<id>/zip`. Count testcase
  elements with a failure or error child per browser; a full browser set is about 62,100 tests.
- E2E: jobs `verify (firefox|webkit)`, artifact `results-<browser>-1`. Each failed test folder holds
  error-context.md and video.webm. Read the frames with `node tools/verify/framesheet.mjs <video.webm>`
  before calling anything flaky (AGENTS.md).
- Locally: `BRN_TEST_BROWSER=firefox|webkit pnpm exec vitest run --config libs/brain/vite.config.mts
--project browser <lib>/` (one library per run); e2e against a built app with
  `BRN_TEST_BROWSER=... TEST_BASE_URL=http://localhost:4300 pnpm exec playwright test -c
apps/ui-e2e/playwright.config.ts <spec> --trace off`.

## Gotchas

- `git add` with a deleted path in the list can fail silently if stderr is hidden; check `git status` before
  committing.
- After moving files, run `pnpm nx reset` before trusting @nx/dependency-checks results.
- `pnpm nx format:write` reformats new html snapshots unless they are named `*-hydration.html` (that pattern
  is in .prettierignore).
- In brain specs the global `describe` has no `skipIf`; import describe from 'vitest'.
- A local `main` branch is needed for the pre-push hook: `git branch -f main origin/main`.

## Pre-push list (CI runs all of these)

lint; format:write then format:check --base=origin/main; typecheck; ratchet; parity --all --check and
--map --check; `pnpm helm-baseline --check`; fence and ratchet node tests; eslint-rules vitest;
`nx test tools`; cli vitest; commitlint; Chromium vitest per touched library. Run them one at a time:
running two heavy jobs at once ran out of memory once (collapsible-next).
