# Handoff: `state` of the 1.x popover (helper38, branch `claude/helper38-popover-state`)

## The bug, on main c573d230

`popover-2.ts` rewrote `state="open"` to `[open]="true"` by itself. Measured in Chromium with both real libraries:

| Popover                       | Open at the start | After an outside press | After Escape | Outputs, outside press |
| ----------------------------- | ----------------- | ---------------------- | ------------ | ---------------------- |
| 1.x `state="open"`            | yes               | closed                 | closed       | `open`, `closed`       |
| 1.x `[state]="s()"`, constant | yes               | closed                 | closed       | `open`, `closed`       |
| 2.0 `[open]="true"`           | yes               | still open             | still open   | `false`                |
| 2.0 `defaultOpen`             | yes               | closed                 | closed       | `false`                |

## The fix

- `state="open"` becomes `defaultOpen`, and `state="closed"` is removed.
- A bound `[state]` is not rewritten. Its step asks for a boolean and for `(openChange)`.
- Two existing cases of `popover-2.spec.ts` asserted `[open]="true"`. They now assert `defaultOpen`.
- One difference stays and is in the note: 1.x emitted `stateChanged` for the start, `openChange` does not. A handler
  beside `state="open"` that filled a variable at the start no longer does.

## Copies of the row

| Map, row                                                  | State                                                                                    |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| popover, `root-state`                                     | fixed here, the only one a health check applied                                          |
| dialog and sheet, `root-state` (only in pull request 183) | report only. The step says to bind `[open]`, without `defaultOpen`                       |
| command, `dialog-open`                                    | was marked `script`, and no script exists: now `agent`, and its step names `defaultOpen` |
| collapsible, `open-inputs` and `expanded-controlled`      | right: name `defaultOpen` for a start value                                              |
| toggle, `state-input`                                     | right: names `defaultPressed` for a start value                                          |
| hover card, tooltip, menus, drawer                        | no row for `state`                                                                       |
| select                                                    | belongs to helper32                                                                      |

## The proof

`libs/brain/popover-next/src/lib/brn-popover-state-1x.spec.ts` renders the 1.x and the 2.0 popover in the browser and
dismisses each with an outside press and with Escape.

The row `dialog-closed` of the command map was marked `script` without a script as well. It is `agent` now.

## Independent review of 62b8ed47, unedited

Verdict: approve. LOW 2 and LOW 4 are done in the next commit, which nobody has reviewed. Open: LOW 1 (the first line says
"becomes open" for a literal too), LOW 3, LOW 5, and the older gaps of question 4. The rows for dialog and sheet that it
misses are in pull request 183, as reports.

```text
# Review of the popover state fix

Commit `62b8ed47`, "fix(cli): keep a popover with a literal state able to close".

**Verdict: approve.** The bug is real, the rewrite is correct in every form I tried, and the tests fail when the fix is undone. There are no BLOCKER, HIGH or MEDIUM findings against this commit. The LOW findings are about message wording and one test gap. Question 4 turned up two older gaps of the same kind in other components. They should get their own changes.

Paths below are relative to `libs/cli/src/generators/healthcheck/`.

## Findings in this commit

### LOW 1: the first line of the message names the wrong target for a literal
- **Where:** `migrations/popover-1x.json:52` (`"to": "open"`), printed by `utils/overlay-migration.ts:133`. Ran.
- **Input:** `<div brnPopover state="closed">` or `state="open"`.
- **What happens:** the report starts with `state="closed" becomes open.` and `state="open" becomes open.` The first reads as the opposite of what the fix does. The second names the input the fix now avoids. The correct text, "becomes defaultOpen, and state="closed" goes", only comes in the third line.
- **Should happen:** the first line names `defaultOpen` for the open literal and "removed" for the closed one, for example with a target per finding, or with `to` written as "defaultOpen, or open when bound".

### LOW 2: the step for a bound state does not offer `defaultOpen`
- **Where:** `migrations/popover-1x.json:55`. Ran.
- **Input:** `<div brnPopover [state]="'open'">`, or a one-way `[state]="s()"` that only sets the start.
- **What happens:** the finding correctly goes to a person, but the only advice is `[open]` plus a write-back in `(openChange)`. For a constant, that means adding a signal and a handler where `defaultOpen` is enough.
- **Should happen:** add one clause: "use defaultOpen if the binding only sets the start value". The toggle, tabs and collapsible rows already say this.

### LOW 3: the lost first `open` event is explained, but nothing marks the handler that depends on it
- **Where:** `healthchecks/popover-2.ts:138-149`; the spec has this exact input and expects the result at `healthchecks/popover-2.spec.ts:142`. Ran in Chromium.
- **Input:** `state="open" (stateChanged)="isOpen = $event === 'open'"`.
- **What happens:** 1.x emits `open` at the start, so `isOpen` becomes true. After the fix, `defaultOpen (openChange)="isOpen = $event"` emits nothing at the start, so `isOpen` keeps its initial value until the first close. The second run is clean, so nothing points at it afterwards.
- **Should happen:** the note already says this, and the old `[open]="true"` rewrite had the same gap, so it is not a regression. When both attributes are on one tag, the finding could say "set the initial value yourself".

### LOW 4: no test protects the `kind === 'plain'` guard
- **Where:** `healthchecks/popover-2.ts:138`. Ran as a mutation.
- **Input:** `[state]="open"`, where `open` is a component field.
- **What happens:** today it is correctly left to a person. With `kind === 'plain'` removed, that binding would be rewritten to `defaultOpen`, and all 58 tests still pass.
- **Should happen:** add `[state]="open"` to the "leaves the bound %s to a person" cases.

### LOW 5 (older, not from this commit): escaped quotes in a `.ts` template are not seen
- **Where:** `utils/template-tags.ts:40`. Ran.
- **Input:** `template: '<hlm-popover state=\'open\'></hlm-popover>'`.
- **What happens:** the tag is not matched, so there is no report and no fix, and the check passes. This affects every attribute on such a tag, not only `state`.

## 1. Is the claim true?

Yes. I read both versions and ran them side by side in Chromium with the brain directives.

| Template | Starts open | After Escape | After an outside press | Trigger opens it again | Events at the start |
|---|---|---|---|---|---|
| 1.x `state="open"` | yes | closed | closed | yes | `open` |
| 1.x `[state]="s()"`, no handler | yes | closed | closed | yes | `open` |
| 2.0 `[open]="true"` (old rewrite) | yes | **still open** | **still open** | n/a | none |
| 2.0 `defaultOpen` (new rewrite) | yes | closed | closed | yes | none |
| 1.x `state="closed"` | no | n/a | n/a | yes | none |
| 2.0 with no attribute (new rewrite) | no | n/a | n/a | yes | none |
| 2.0 `[open]="false"` (old rewrite) | no | n/a | n/a | **never opens** | none |

- The old rewrite of `state="closed"` was just as broken: neither the trigger nor `api.open()` could open the popover. The commit message does not mention this, but the commit fixes it.
- **Why it happens:** the 1.x `BrnOverlay` runs an effect that calls `open()` or `close()` only when `state` changes. In 2.0, `BrnPopover` treats any defined `open` as controlled.
- **Focus:** it moves into the content at the start in both versions.
- **Helm:** `HlmPopover` in `popover-next` forwards `defaultOpen` (read).

## 2. Does the rewrite change behaviour or break a template?

I found no broken template. All of these were run.

- **Rewritten correctly:**
  - `hlm-popover`, `hlmPopover`, `brn-popover` and `brnPopover`
  - double quotes, single quotes, no quotes, and spaces around `=`
  - self-closing tags
  - tags over several lines (removing `state="closed"` leaves no blank line)
  - several edits on one tag
  - inline templates in backticks, single quotes and double quotes
  - a test `render(...)` call
- **Left alone, correctly:** `[attr.state]`, `data-state`, and `state` on `hlm-dialog`.
- **Left to a person:** `[state]`, `bind-state`, `state="{{ x }}"` and a bare `state`.
- **Handler beside it:** a `(stateChanged)` handler that compares with `'open'` or `'closed'` is rewritten. `on($event)` is reported and left.
- **References:** `p.open()` becomes `p.api.open()` (brain) or `p.popover.open()` (helm). It works after `state="closed"` is removed. With the old `[open]="false"` it did nothing.
- **Second run:** a second fix changed nothing in any case. Only findings meant for a person remained.
- **Messages:** the step reads correctly for the literal and the bound case, apart from LOW 1 and LOW 2.

## 3. Do the tests prove it?

Yes, except for LOW 4. The spec passes, 58 of 58.

| Mutation | Result |
|---|---|
| Write `[open]="true"` again | 4 tests fail |
| Write `[open]="false"` for closed | 1 fails |
| Remove `state="closed"` but keep the space before it | 1 fails |
| Swap open and closed | 5 fail |
| Stop reporting a bound state | 4 fail |
| Drop the `kind === 'plain'` guard | **none fail** |

**The two changed expectations are legitimate.** Both asserted `[open]="true"`, which is the bug itself. Each now asserts `defaultOpen`, and the rest of each assertion is unchanged. No test was removed or loosened. The spec checks text only, so the runtime behaviour is shown by the browser run above, not by a test in the commit.

Also run: the migration docs page matches the map (`migration-docs.mjs --check`), Prettier passes on the two TypeScript files and the map, and the CLI spec project type-checks.

## 4. Is the same mistake elsewhere?

**No other healthcheck makes this rewrite automatically.** The nearest candidate, `pagination-page.ts` (`currentPage` to `page`), is safe because both are `model()` inputs on the numbered paginations (read).

**Rows that already warn about it (read):** checkbox, switch, radio group, slider, tabs, toggle, toggle group, collapsible, accordion, and the `checked` input of the three menus.

**Gaps, all older than this commit:**

- **MEDIUM: dialog, alert dialog and sheet have no row for `state`, `(stateChanged)` or `(closed)`.** `migrations/dialog-1x.json` and `migrations/sheet-1x.json` never mention these inputs and outputs, and I found no healthcheck that reads them.
  - Ran: `<div brnDialog state="open">` opens in 1.x. On the 2.0 dialog it stays closed, with no error, because a static unknown attribute is ignored.
  - Should happen: the dialog gets the same row and rewrite as the popover. Alert dialog and sheet were read, not run.
- **MEDIUM: select has no row for a one-way `[value]`.** `migrations/select-1x.json` does not mention it.
  - Ran: with `[value]="'apple'"`, picking "orange" shows orange in 1.x and stays on apple in 2.0.
  - Combobox, autocomplete and navigation menu look the same from the code: a 1.x `model()` became a controlled input. Combobox and navigation menu have no row for it, and autocomplete has no map at all. Those three were read, not run.
- **LOW: `migrations/command-1x.json:104` (`dialog-open`).** The step says to bind `[open]="state === 'open'"` and `(openChange)`, but not that the value must be written back, or that `defaultOpen` fits a start value. The 1.x command dialog manages itself after the start. The row says `"by": "script"`, but I found no healthcheck that handles it. Read.
- **Hover card and tooltip:** 1.x has no open or state input, so the mistake cannot occur there. Read.

## Not checked

- The helm popover in a browser. I ran the brain directives and only read the helm wrapper.
- Server rendering. 1.x opens after the first render in the browser, while 2.0 handles `defaultOpen` in `ngOnInit`, so the server HTML may differ.
- Several popovers starting open on one page, or a start-open popover inside a dialog.
- The whole CLI test suite, lint and build. I ran only the popover-2 spec, the docs check, Prettier and the type check.
- The rendered migration page in the docs app.
```

## Explicit-state review of 798b2d3d, unedited

Verdict: pass. Findings 1, 2, 3 and 5 are done in the commits after it, which nobody has reviewed. Finding 4 is left.

````text
# Explicit-state review of the popover state branch

```
explicit-state: pass
```

The verdict covers the part under `libs/brain/popover-next`. Outside it, one sentence of the `root-state` row is false and should be fixed.

Reviewed at `798b2d3d`. The branch moved to `eaff17a5` during the review. The spec, the popover row and the `dialog-open` row are the same there; the merge from main and the later command-row commit were not reviewed.

## Findings

### Should fix

**1. `libs/cli/src/generators/healthcheck/migrations/popover-1x.json:54` (row `root-state`): one sentence is false.** Ran. The generated copy, `migrating-to-2.data.ts:4628`, has the same text.

The row says "The outputs do not report a start with `defaultOpen`". `openChange` and `openChangeDetails` do stay silent, but `openChangeComplete` emits `true` once the entry has finished (`model/brn-popover-transition.ts`, case `enter-finished`).

| Popover with `defaultOpen` | What the three outputs logged |
|---|---|
| After the start | `complete:true` |
| After an outside press | `complete:true`, `details:false`, `change:false`, `complete:false` |

Suggested text: "`openChange` and `openChangeDetails` do not report a start with `defaultOpen`, where 1.x emitted stateChanged with 'open'; `openChangeComplete` emits true once it has opened."

### Notes

**2. `command-1x.json`, row `dialog-open`: the same start difference is missing.** Ran. The 1.x command dialog emits `stateChange` with `'open'` when it starts open. With `defaultOpen`, 2.0 emits nothing on `openChange`, only `openChangeComplete` with `true`. A handler that relied on the first `'open'` stops running, and the row does not say so.

**3. `brn-popover-state-1x.spec.ts:95-98`: a late extra emission would go unseen.** Read. `changes` is compared once, before the second `settle`. If one press asked to close twice, with the second request arriving later, the case would still pass. Repeating the `changes` assertion after line 96 closes the gap.

**4. `brn-popover-state-1x.spec.ts:98`: the poll adds nothing in the "stays open" case.** Read. `waitFor` on `true` passes on its first try, so the preceding `settle` (three rounds of change detection, stability and a frame) is the only wait. That is enough here because the popup has no exit animation, and the mutation below confirms it. With an exit animation the case could pass while the popup was still leaving.

**5. "cannot be closed without it" and "nothing else can close the dialog" are slightly too strong.** Read. The parent can also set its value to `false` for its own reasons. "The user cannot close it without it" would be exact.

## Does the spec prove what it says?

Yes. All 6 cases pass on the unchanged code (ran). I then broke the engine in `model/brn-popover-close-request.ts`, one way at a time:

| Mutation | Result |
|---|---|
| A bound `open` closes by itself | Both "stays open with a bound open" cases fail, the other 4 pass |
| An uncontrolled popover ignores every close request | Both "closes with defaultOpen" cases fail, the other 4 pass |

- **Names:** each case checks that the popover started open, which change was emitted, and whether the content is still in the document. That matches its title.
- **Events:** the spec dispatches DOM events on the page and never calls `send`, so it sends no untrue event to the model. They are synthetic, not real browser input.
- **Flakiness:** I found no fixed-time sleep. The start check at line 92 is not polled, but it follows a full `settle`. The spec passed in the one unmodified run; I did not repeat it to measure flakiness.

## Are the rows true?

**`root-state`**

| Statement | Result |
|---|---|
| 1.x reads `state` when the value changes, and can still close itself | True. Ran with a one-way `[state]`; the effect is in `brn-overlay.ts` |
| A bound `open` has the parent as its only writer | True. Ran: an outside press and `api.close()` both leave it open |
| 1.x emitted `stateChanged` with 'open' at the start | True. Ran |
| The outputs do not report a start with `defaultOpen` | False, see finding 1 |
| `state="open"` becomes `defaultOpen`, `state="closed"` goes | True. The health check does this, and its 59 tests pass (ran) |
| A bound `[state]` needs `[open]` and a write-back in `(openChange)` | True, with the wording of finding 5 |
| A binding that only sets the start value becomes `defaultOpen` | True. Read: brain and helm both expose the input |

**`dialog-open`**

| Statement | Result |
|---|---|
| 2.0 has `[open]`, `defaultOpen` and `(openChange)`, on dialog-next | True. Ran on `hlm-command-dialog` |
| On 1.x the dialog could close itself under a one-way `[state]` | True. Ran with Escape; `linkedSignal` in the 1.x helm file |
| `defaultOpen` can be dismissed, a bound `[open]` stays open | True. Ran with Escape |
| `(openChange)` replaces `(stateChange)` | True, apart from the start emission in finding 2 |

**Is there really no script for `dialog-open`?** Correct, there is none. Read: no health check reads `command-1x.json` or matches `hlm-command-dialog`. The only one that names a command part is `hlm-input-id.ts`, for `hlm-command-input`. The popover check only looks at popover roots. `agent` is also the right label because a bound `[state]` needs a decision.

## Checklist

1. Stored state outside the model: none found. The `changes` arrays in the test hosts only record outputs.
2. Re-derived modes: none found.
3. Untrue events: none found.
4. Intercepted outputs: none found. The hosts listen in the template and cancel nothing.
5. Undecided pairs: none found. The branch adds no state kind or event type.
6. Coordination outside a model: none found.
7. Ratchet: none found. No file under `tools/` changed, and `pnpm ratchet --only explicitState --report` says no count is above its baseline (ran).

The migration docs check and Prettier on the spec and the two JSON maps also pass (ran).

## Not checked

- Lint, typecheck, build and the full test suites.
- The spec under repeated runs, under load, or in a browser other than Chromium.
- `62b8ed47`, except where the two rows depend on it.
- The commits after `798b2d3d`, except to see that the reviewed spec and rows did not change.
- Any row other than `root-state` and `dialog-open`.
````
