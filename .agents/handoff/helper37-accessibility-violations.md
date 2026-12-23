# The 56 accessibility violations of "Every page loads"

Read on main `f03388bb0`, 23 December 2026. No library, story, rule or baseline was changed.

## Result

- **There are 28 violations, not 56.** CI runs the check with zone.js and zoneless, and the report adds both. The same 28 come
  back in each mode, on 24 of 534 pages, and they match `tools/ratchet/a11y-baseline.json` exactly.
- **Two are in 2.x libraries**, `avatar-next` and `button-next`. Both are shadcn's own colours, which
  `tools/ratchet/README.md` ("Known shadcn contrast failures") already records as accepted. There is nothing to fix in them
  without a decision of the owner, see below.
- **No 2.x library has a fault in its markup, roles or names on these pages.** Where a 1.x library below has a 2.x
  counterpart, the pages of the counterpart have 0 violations.

A violation is one rule on one page, however many elements it hits.

| Group                                          | Violations |
| ---------------------------------------------- | ---------- |
| (a) fault in a 2.x library                     | 2          |
| (b) fault in a 1.x library                     | 12         |
| (b) fault in a story, the library is not wrong | 10         |
| (c) the rule does not fit the test page        | 4          |

## (a) 2.x libraries: 2

| Page                   | Rule           | What                                                                                     |
| ---------------------- | -------------- | ---------------------------------------------------------------------------------------- |
| `avatar-next--group`   | color-contrast | `hlm-avatar-group-count`: `text-muted-foreground` on `bg-muted`, 4.34:1, needed is 4.5:1 |
| `button-next--default` | color-contrast | destructive button: `text-destructive` on `bg-destructive/10`, 4.1:1, needed is 4.5:1    |

## (b) 1.x libraries: 12

"No `-next` yet" means that the rewrite has to solve it.

| Page                                                   | Rule                        | What                                                                                       | 2.x counterpart |
| ------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------ | --------------- |
| `button--destructive`                                  | color-contrast              | shadcn's destructive colours, as in (a)                                                    | same fault, (a) |
| `badge--destructive`                                   | color-contrast              | shadcn's destructive colours, 4.1:1                                                        | no `-next` yet  |
| `bubble--variants`                                     | color-contrast              | shadcn's destructive colours, 4.1:1                                                        | no `-next` yet  |
| `kbd--default`                                         | color-contrast              | shadcn's muted colours, 4.34:1                                                             | no `-next` yet  |
| `message--conversation`                                | color-contrast              | shadcn's muted colours on the 1.x avatar fallback, 4.34:1                                  | no `-next` yet  |
| `calendar--default`, `calendar--range-multiple-months` | color-contrast              | days of the other month have `opacity-50`, 3.69:1, and can be pressed                      | 0 violations    |
| `resizable--default`, `resizable--dynamic-panels`      | aria-required-attr          | the handle has `role="separator"` and can be focused, but no `aria-valuenow`               | 0 violations    |
| `scroll-area--default`, `scroll-area--vertical`        | scrollable-region-focusable | the viewport of `ngx-scrollbar` cannot be focused, so the keyboard cannot reach the scroll | 0 violations    |
| `autocomplete--transform-option-value`                 | button-name                 | the clear button of `hlm-autocomplete-input` holds only an icon and has no name            | 0 violations    |

## (b) Stories: 10

| Page                                                          | Rule                  | What                                                                                    |
| ------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------- |
| `avatar--default`                                             | color-contrast        | the story's own colours, `bg-sky-600 text-sky-50`, 3.77:1. The 2.x story uses `sky-800` |
| `input-otp--default`, `input-otp--masked`                     | label                 | no label and no `aria-label` on the input                                               |
| `native-select--default`                                      | select-name           | no label and no `aria-label` on the select                                              |
| `radio-group--validation`, `radio-group--with-hint-and-error` | label                 | `<label hlmLabel>` stands beside each radio without a `for`                             |
| `item--image`                                                 | aria-allowed-role     | `<a href role="listitem">`: the role takes the link away from a screen reader           |
| `sidebar--default`, `sidebar--right-side`                     | list                  | `<hlm-sidebar-separator>` stands directly in a `<ul>`                                   |
| `tabs--disabled`                                              | aria-valid-attr-value | the story has no panels, so `aria-controls` names an element that does not exist        |

### Checked against the docs, 16:00 UTC

The lead's rule: a story that writes it as the docs do is no story fault, because the docs tell people to write it this way.

| Story               | Docs                                                                                                                                                  | Result              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| avatar (1)          | do not use these colours                                                                                                                              | fixed               |
| radio-group (2)     | `for` and `inputId` on every radio                                                                                                                    | fixed               |
| sidebar, `list` (2) | the separator stands between groups, not in a list                                                                                                    | fixed               |
| input-otp (2)       | `input-otp.preview`, `--alphanumeric` and `--disabled` have no name                                                                                   | open, fault of docs |
| native-select (1)   | `native-select.preview`, `--rtl`, `--groups`, `--disabled` and `--invalid` have no name                                                               | open, fault of docs |
| item (1)            | `item--image.preview` has the same `<a role="listitem">`                                                                                              | open, fault of docs |
| tabs (1)            | `tabs--basic`, `--with-icons`, `--line` and `--icon-only`, `collapsible--file-tree` and `message-scroller--opening-position` have tabs without panels | open, fault of docs |

The fixes are on `claude/helper37-story-names`. The report per mode is on `claude/helper37-violations-per-mode`.

## (c) The rule does not fit the test page: 4

`landmark-main-is-top-level` and `landmark-no-duplicate-main`, each on `sidebar--default` and `sidebar--right-side`.
`hlmSidebarInset` is a `<main>`, as in shadcn, and in an app it is the only one. The test page stands inside the docs app,
whose shell (`apps/app/src/app/app.ts`) has a `<main>` of its own. Nothing was silenced.

## For the owner: shadcn's colours

7 of the 28 have one cause, two colours of the light theme: `avatar-next--group`, `button-next--default`,
`button--destructive`, `badge--destructive`, `bubble--variants`, `kbd--default` and `message--conversation`.

- **A: leave them.** This is the rule today: Helm uses shadcn's classes exactly. Then `badge`, `bubble` and `kbd` are missing
  in the list of `tools/ratchet/README.md`.
- **B: make the two theme colours a little darker.** The classes and the parity count stay. By calculation
  `--muted-foreground` passes on `--muted` at `oklch(0.54 0 0)`, today `0.556`. `--destructive` passes on its 10 % tint at
  about `oklch(0.52 0.245 27.325)`, today `0.577`, but not on the 20 % tint while the pointer is over the button (3.9:1).
  The themes that the CLI writes hold their own copies, so they change too, and so do many screenshots.
- **C: change the classes of the two 2.x parts.** Each then differs from shadcn and needs an entry in `shadcn-allow.json`.

Recommended: A for 2.0, because it is the decision on record, and B as a question for after it.

## What this check does not see

- Only the first state of a page. No popup is open, nothing is hovered or invalid.
- Only the light theme.
- What axe cannot decide ("incomplete") is not recorded, for example text over a picture.
- On pull requests the report compares only the zone.js run with the baseline.

## Run it again

```sh
VERIFY_BUILD=1 pnpm nx build app
node tools/verify/verify.mjs --all --prebuilt -- --grep "test pages render"
```

`pnpm verify _pages` does not work: `_pages` is not a component. All 534 pages ran with zone.js on a build of `f03388bb0`. The 24
pages with violations ran again zoneless, on a build of `claude/helper37-invalid-dates` (`78875587e`), which has the same
main and changes only the 2.x calendar and date picker.

## Review of the two branches, unedited, from a fresh agent

It read `claude/helper37-story-names` at `c89714699` and `claude/helper37-violations-per-mode` at `8d77e0ccb`. Findings B1 to B4
are fixed in `f90121652`, each with a test, except the last sentence of B4: no workflow runs `tools/verify/__tests__`. That is
for the lead to decide. `f90121652` was not reviewed again.

Two notes to it. Of B2, a lost shard still gives a lower count for its mode, because the results do not say what is missing. And
the 2 that remain on each sidebar page are the two landmark rules of group (c), measured in the browser, not unnamed buttons.

**A (story-names): approve, no findings.**
**B (violations-per-mode): fix finding 1 first; the rest is minor.**

**B findings**

1. **Medium, `tools/verify/lib/violations.mjs:17` and `tools/verify/README.md:26` (ran).** Only totals are compared. One violation on page a in zone.js only, plus one on page b in zoneless only, prints "1 in each mode, on 2 pages". The README says that means both runs found it. The gate skips zoneless, so this hides a zoneless-only fault from the summary. Compare counts per page (ideally rule ids too) before saying "in each mode", and add that test.

2. **Low, `violations.mjs:9-16` (ran).** Missing results look like real numbers.
   - Zoneless tests all skipped: "3 with zone.js, 0 zoneless".
   - One lost shard: a lower count for that mode.
   - A whole mode missing: a bare "2 on 1 page", without naming the mode.

3. **Low, `violations.mjs:13` (ran).** The place key omits `file`. Two spec files in one component with the same describe path and title count as "1 test"; the violation total stays right. A scan of 796 literal test titles found no such collision today.

4. **Low, `violations.test.mjs` (ran mutations).** A wrong total is caught, but these mutants survive: counting only a test's first check, dropping component and path from the key, removing the `mode` default, and `every` → `some`. No workflow runs `tools/verify/__tests__` (already so before this branch).

**B, no finding**

- Several checks in one test are summed, as before. Missing `mode` counts as zone.js.
- Missing `path` throws, but `readRun` always sets it.
- Nothing parses the table cells as numbers (read).
- `tools/ratchet/lib/a11y.mjs` is unchanged, and the gate still uses `pageViolations`.
- The verify story tests and the ratchet a11y test pass.

**A, no finding**

- **Avatar:** contrast rises from about 3.8 to 7.5 (calculated).
- **Radio and sidebar:** I ran axe in jsdom on simplified template markup, not the real pages. `label` (3 nodes) and `list` (1 node) are gone, with no rule disabled. The sidebar's unnamed buttons remain, matching its baseline of 2.
- **Ids:** no duplicates in the radio or sidebar templates.
- **Generated pages:** the generator's `--all --check` exits 0.
- **Baseline:** exactly five entries changed, all down, all for these pages.
- **Specs:** none targets the changed stories by name. The radio-group spec uses only `default` and `label-for`, both untouched. The generic page checks do load them, so screenshots will change.

Not run: Playwright, or axe on the real pages.
