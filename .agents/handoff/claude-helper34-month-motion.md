# Handoff: `claude/helper34-month-motion`, state of 2026-12-28

The pull request text is in `claude-helper34-failing-form.md` ("Pull request text: month motion"). This branch stands on
`claude/helper34-day-labels`, which stands on `claude/helper34-clear-button`; both are merged in. Merge them first, in that order.
Fork main `d7cda2c91` is merged in.

## State

Date picker parity: 944 of 1,035 on the day labels, 1,003 of 1,039 on this branch (`rdp-228` to `rdp-286`). The total grows by 4
because four of those traces were `not applicable` before and are `covered` now. One review read the three commits of the slide
(`198bc7c7e`, `104f40c99`, `8889d9f99`) after the merge: pass, no blocker. All 59 trace titles are unchanged and no trace was moved
out of the total. It found no explicit-state rule broken in the new brain files. Nobody reviewed the commit after the merge.

The merge had one conflict, `apps/ui-e2e/story-report.json`: the side of main was taken and the file was written again with
`node tools/verify/story-to-test-pages.mjs --all` (537 pages).

## What was done after the merge

- Fixed: the ratchet failed (`@nx/workspace-overlay-core-owned`, calendar-next 0 to 1). The motion model imported the type
  `BrnDecision` from `@spartan-ng/brain/core/pure`; it now comes from `@spartan-ng/brain/core`, as in every other model.
- New test: in the `around` layout the month buttons get `z-index: 1` and no `pointer-events` during a slide. It fails when
  `hlmCalendarRaised` sets `pointer-events` for every layout.
- New spec `brn-calendar-motion-runner.spec.ts`: the copy of the old month has no `id`, `name`, `form`, `for` or `aria-live`, so a
  checked radio of the month stays checked. It fails when `name`, `form` and `for` leave the pattern of the runner.

## Open, from the review, not changed

- **Default and `after` layout, a popover that closes during a slide.** The month buttons get `pointer-events: auto` for the
  300 ms of the slide (`hlm-calendar.classes.ts`, `hlmCalendarRaised`), because the nav above the months lets presses through. That
  also wins over `pointer-events: none` of a closing popover, so a press on a month button there still changes the month. Read in
  the source, not run. `around` does not have it. A repair is a design decision.
- In `around` the month buttons are inside the month, so the inert copy holds a copy of them too. On the last allowed month the
  dimmed live button has the undimmed copy under it for the slide. No test.
- `rdp-267` to `rdp-272`: the tests read the other month than the one the title names, because upstream's first
  `[data-animated-month]` is the entering one (the note of the section says so). Upstream's `useAnimation.test.tsx` is not on this
  machine: not checked.
- The model's `sliding` state does not say which copy it waits for. With two animations on a caption of an app's own calendar a
  late `animationcancel` could end a newer slide. No failing case was found with `hlm-calendar`.
- The slide in a right-to-left calendar has no test.
- `calendar-next--animate: 0` in `tools/ratchet/a11y-baseline.json` is measured on the still page, not during a slide.
- The browser tests of the slide and the story did not run on this Mac. CI (`verify`) is the proof.

## A test that fails on macOS only: [old-dp-24]

See `claude-helper34-clear-button.md`. Because of it `pnpm check:primitive date-picker-next` stops at the helm tests on a Mac; run
`pnpm parity --all --check`, `pnpm nx format:check` and `pnpm ratchet` by hand after it.
