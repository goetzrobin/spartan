# Handoff: `claude/helper34-clear-button`, state of 2026-12-28

The pull request text is in `claude-helper34-clear-button-pr.md`. Older notes are in `helper34-calendar.md`.

## State

Fork main `bfc87d389` is merged in. One review read the whole diff against main after the merge (verdict: changes needed, two
findings to fix, both fixed in the commit after the merge). Nobody reviewed that fix commit.

## What the review found and what was done

- Fixed: `brnKeepDatePickerAttributes` wrote an attribute only when it was absent. The 2.x `BrnButton`
  (`@spartan-ng/brain/button-next`) writes `tabindex="0"` on a native button, so a clear button that is also a 2.x `hlmBtn` was a
  tab stop again when the date picker stood before the button in `imports`. Reproduced by a red test first. The helper now writes
  the value when it differs.
- Fixed: the lock test read `disabled` and `data-disabled` with `every`, so one stale mark did not fail it. It reads each mark.
- Not changed, by reading only:
  - `[attr.tabindex]` of an app is overwritten; `tabindex` and `[tabindex]` win.
  - `hlmDatePickerClear` has fixed classes (ghost, `icon-xs`). `hlmInputGroupButton size="sm"` beside it puts two size classes on
    the button. The migration row tells the app to drop `hlmInputGroupButton`.
  - The migration text says the date is also cleared when the focus leaves the emptied field. The spec proves Enter only.
  - `libs/brain/combobox-next/src/lib/brn-combobox-parts.ts` has a static `tabindex: '-1'` on its clear button and no keep helper.
    A shared keep helper in `libs/brain/core` is a candidate; not built.
- "As in Base UI" for `tabindex="-1"`: not checked against Base UI source in this round.

## A test that fails on macOS only: [old-dp-24]

`libs/helm/date-picker-next/src/lib/hlm-date-picker-multiple.1x.spec.ts:68` presses Control+A to select the text before it types.
On this Mac the old text stays (received `15/06/2024, 17/06/202415/06/2024`), on fork main too. It passes in CI (Linux). Because of
it `pnpm check:primitive date-picker-next` stops at the helm tests on a Mac; run `pnpm parity --all --check`,
`pnpm nx format:check` and `pnpm ratchet` by hand after it. Do not change the test without the owner's word.

## Local setup

The brain specs need `NODE_OPTIONS=--max-old-space-size=6000`, as CI sets it. Without it Node stops on the heap limit.
