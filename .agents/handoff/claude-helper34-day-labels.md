# Handoff: `claude/helper34-day-labels`, state of 2026-12-28

The pull request text is in `claude-helper34-failing-form.md` ("Pull request text: day labels"). This branch stands on
`claude/helper34-clear-button`, which is merged in; merge that one first. Fork main `d7cda2c91` is merged in.

## State

Date picker parity: 942 before, 944 on this branch (`rdp-194`, `rdp-195`). One review read the two commits of the day labels
(`b0572136b`, `db3739bb6`) after the merge: pass, no blocker. It found no reworded trace title and no trace moved out of the total.
Nobody reviewed the commit that puts the anchors back (below).

## What the review found and what was done

- Fixed: ten day locators of `apps/ui-e2e/src/calendar-next/calendar-next.spec.ts` had lost `exact: true` and fourteen day helpers
  of the helm calendar specs had become a pattern without anchors. Each is now `^(Today, )?<date>(, selected)?$`, so a name with
  anything else around the date fails again. The browser test was NOT run on this Mac; CI (`verify`) is the proof.
- Not changed, for the owner or the lead to decide:
  - `hlm-calendar.formats.ts` joins the words with `', '`. With Arabic, Amharic or Japanese labels the name has a Latin comma. Only a
    whole `labelDayButton` function of the app changes that.
  - The default name says "selected" for a day in the middle of a range, but a custom `labelDayButton` gets `selected: false` for
    that day (`brn-calendar-range.ts`). By reading, react-day-picker gives `selected: true` there: checked against a built
    `labelDayButton.js` of 10.0.1 on this machine, not against the pinned commit.
  - The English defaults "Today" and "selected" now stand in the names of the Hebrew, Hijri and Ethiopic calendars and of other
    locales until the app sets `todayLabel` and `selectedLabel` (config or the `labels` input).
  - 1.x had no `aria-label` on the day button (its name was the day number). `calendar-1x.json` has no row about the name.
  - `rdp-199` is still open.

## A test that fails on macOS only: [old-dp-24]

See `claude-helper34-clear-button.md`. Because of it `pnpm check:primitive date-picker-next` stops at the helm tests on a Mac; run
`pnpm parity --all --check`, `pnpm nx format:check` and `pnpm ratchet` by hand after it.
