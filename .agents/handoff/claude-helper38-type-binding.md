# The type the app writes wins on every button part

Branch `claude/helper38-type-binding`, on `claude/helper38-part-type` `e30962d90`, with main merged.

## What the removal breaks

Nine parts lose their `type` input: `brnButton` and `hlmBtn`, the triggers of menu and dropdown menu, accordion and collapsible, `brnToggle` and `hlmToggle`, the item of a toggle group, and `hlmAlertDialogAction` and `hlmAlertDialogCancel`. The triggers of navigation menu and tabs had no input and stop binding the type.

- Code that uses the input as an input breaks: `inputs: ['type']` in a `hostDirectives` entry, `setInput('type', ...)`, `inputBinding('type', ...)` and `trigger.type()`.
- In a template `type`, `[type]` and `[attr.type]` work on the button. `[type]` takes any string: it is no longer checked against button, submit and reset.
- `[type]` on an element that has no such property, as a `div` with `brnButton`, is an error now (NG0303).
- A `[type]` that another directive on the same button takes as its input no longer reaches the button. A static type and `[attr.type]` do.
- `[attr.type]="'submit'"` on a collapsible trigger, a toggle, a toggle group item or an alert dialog button did nothing at first in 1.x. It submits the form now.
- The types `BrnButtonType` and `BrnToggleType` are gone.
- `<button brnButton [nativeButton]="false">` has the type button now. It had none and submitted. Base UI gives each button it renders the type, `internals/useRenderElement.mjs:143`.

## Measured before the change

A plain button in a form, in Chromium. The app writes "submit"; the cell is the type in the DOM.

| Part                                                                           | Version | none   | static | `[type]` | `[attr.type]` |
| ------------------------------------------------------------------------------ | ------- | ------ | ------ | -------- | ------------- |
| `hlmBtn`, `brnButton`                                                          | 1.x     | none   | submit | submit   | submit        |
|                                                                                | 2.0     | button | submit | submit   | button        |
| `hlmDropdownMenuTrigger`                                                       | 1.x     | button | submit | submit   | submit        |
|                                                                                | 2.0     | button | submit | submit   | button        |
| `hlmNavigationMenuTrigger`                                                     | 1.x     | none   | submit | submit   | submit        |
|                                                                                | 2.0     | button | submit | button   | button        |
| `brnTabsTrigger`                                                               | 1.x     | button | submit | submit   | submit        |
|                                                                                | 2.0     | button | button | button   | button        |
| `brnAccordionTrigger`                                                          | 1.x     | button | submit | submit   | submit        |
|                                                                                | 2.0     | button | submit | submit   | button        |
| collapsible trigger, toggle, toggle group item, alert dialog action and cancel | both    | button | submit | submit   | button        |

In Base UI 1.10.0 the type of the app wins: `useButton` merges it after its own (`internals/use-button/useButton.mjs:182-187`), and `button/Button.mjs:36`, `menu/trigger/MenuTrigger.mjs:196`, `navigation-menu/trigger/NavigationMenuTrigger.mjs:294` and `tabs/tab/TabsTab.mjs:177` pass it on.

## The model of the button, before and after

|                       | Before                                                                | After                                                                                                                  |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `BrnButtonAttributes` | `host`, `type`, `tabIndex`                                            | `host`, `tabIndex`                                                                                                     |
| `BrnButtonMarks`      | `type`, `role`, `tabIndex`, `disabled`, ...                           | `role`, `tabIndex`, `disabled`, ...                                                                                    |
| `BrnButtonType`       | exported                                                              | gone                                                                                                                   |
| view spec             | checked `type` for a disabled button, a custom host and a custom link | those three checks are gone; the type is checked on the element, by `ng-btn-8`, `ng-btn-9` and the spec over all parts |

No state kind, event or row of the transition table changed.

## Tests

Red first: 8 of 108 in brain (seven parts, and the static type on the tabs trigger) and the new helm test. The spec over all parts has no exception left for a part that binds its type.

Changed existing tests: the view spec above; the titles of `ng-btn-8` and `ng-tgl-3`, which spoke of the input, with their traces; the stored server pages of accordion and tabs, where only the order of the attributes changed; the snapshot of the docs data, which lost 14 `type` inputs and nothing else.

## The CLI

Rows: `trigger-type-input` (collapsible), `button-type-input` (toggle), `item-type-input` (toggle group), `alert-action-type-input` (dialog), and `trigger-type-input` for the triggers of dialog and alert dialog (in the dialog map), sheet and drawer, which had the input in 1.x too. `Names 2.0 does not have` reports the input in a `hostDirectives` entry and in an `inputBinding`. It does not report `setInput('type', ...)`, because the call does not say which directive it reaches, nor a list in a constant, a spread, `as const`, `forwardRef` or an import with another name. Angular rejects such an entry itself (NG0311, NG0315).

## Open

1. The popover trigger had the input too. `popover-1x.json` has the row `trigger-type`, which speaks of the template only. The code finding does not cover `BrnPopoverTrigger` and `HlmPopoverTrigger`.
2. **Step for the move of trace to 2.0:** take `type` out of the inputs in `libs/helm/trace/src/lib/hlm-trace-collapsible-trigger.ts:14`. It is right today, with the 1.x trigger, and Angular rejects it on the 2.0 one (NG0311).
3. The parts with a static host type move to the same function in a later unit, see `claude-helper38-part-type.md`.
4. In one mixed run of the reviewer, "should not set data-focus-visible when focused by a pointer" of `brn-button-ng-primitives.spec.ts` failed once, with no focus after the click. There is no recording, so the cause is not known. It passed in ten more runs, five with and five without this change.

## Review

A fresh agent reviewed the patch before it was committed. Its text follows unedited, without one last line it marked as private: it was about its working files. After it, findings 1 to 3 and 5 were done, the sentence of 4 is in the rows, and `[type]` on the cancel button has a test (9). Its second look at these changes and at the rows for dialog, sheet and drawer is at the end. The gap it still names, a bound type that changes later, is tested for the function itself in `brn-default-button-type.spec.ts` (`submit`, then `reset`), not for each part.

---

explicit-state: pass

Reviewed: the type-binding patch on `e30962d90`, in a detached worktree. I ran the same probe on base and on the patch, in Chromium. No blocker. Findings 1 to 3 are small text and dead-code fixes to make before the commit.

## Findings

**Should fix**

1. **Unused function** (confirmed by search). `libs/brain/tabs-next/src/lib/brn-tabs-dom.ts:202`
   - The patch removes the only caller of `brnTabsNativeButton`. The definition is its only mention left under `libs`.
   - Should be: remove it.

2. **Parity text and test titles still describe the removed input** (read)
   - `libs/brain/button-next/parity/button-traces.md:53` lists `type` (default `button`) as an input of the brain button. Line 55 lists it among what the native host gets.
   - The title "takes the type input" is still in `button-traces.md:302` and `libs/brain/button-next/src/lib/brn-button-angular.spec.ts:39` (`ng-btn-8`).
   - The title "the type input sets the button type" is still in `libs/brain/toggle-next/parity/toggle-next-traces.md:189` and `libs/brain/toggle-next/src/lib/brn-toggle.spec.ts:542` (`ng-tgl-3`). The quoted 1.x title on line 190 can stay.
   - The assertions in both tests are still right. Only the words are wrong.
   - Should be: the type is `button` unless the button has one. Change the trace and the spec title together.

3. **The four new rows say `[attr.type]` keeps working, but in 1.x it did not** (confirmed). The `note` of `trigger-type-input`, `alert-action-type-input`, `button-type-input` and `item-type-input`.
   - Input: the 1.x `brnToggle`, `brnCollapsibleTrigger` and `hlmAlertDialogAction`, each with `[attr.type]="'submit'"`.
   - Output in 1.x: `type="button"` after the first render on all three. In 2.0 the same template gives `submit`, so the button now submits its form. I did not run the 1.x toggle group item. Its host binding is the same.
   - Should be: "`type` and `[type]` keep working; `[attr.type]`, which 1.x overwrote at first, works now". Then regenerate the docs page.

**Notes**

4. **A `[type]` taken by another directive no longer reaches the button** (confirmed)
   - Input: `<button brnToggle appInput [type]="'submit'">`, where `appInput` is the user's directive with an input named `type` that it does not render.
   - Output: base gives `submit`, the patch gives `button`. The same happens on every part that had the input. Tabs and navigation menu triggers gave `button` before too.
   - It follows from the design. A static `type="submit"` and `[attr.type]` are not affected. The rows could say it in one sentence, because nothing reports it.

5. **`nativeButton=false` on a real `<button>` changed** (confirmed)
   - Input: `<form><button brnButton [nativeButton]="false">`.
   - Output: base has no type and submits. The patch has `type="button"` and does not submit. With `type="submit"`, base removed the attribute and the patch keeps it. Both submit.
   - This is a misuse of the input and the new result is safer, but no test covers it. I could not compare it with Base UI, whose source is not installed here.

6. **Hosts that are not a button** (confirmed)
   - `<a brnButton href type="button">` now keeps the attribute, and `[type]` on a link writes one. Base removed both. It has no effect on a press.
   - `[type]` on a `<div>` with `brnButton`, `hlmBtn` or `brnMenuTrigger` now gives NG0303. It was accepted before. The 1.x button had no such input either, so this is no 1.x regression.

7. **What the CLI finding misses** (confirmed)
   - Not reported: `inputs: ['type'] as const`, a constant array, a spread, `forwardRef(() => HlmToggle)`, an import alias, `twoWayBinding('type', …)`, and an exported entry in a file without the word `hostDirectives`.
   - Angular rejects such an entry itself: NG0311 for a host directive and NG0315 for `inputBinding`. So the loss is only a friendlier message.
   - One false report: a user's own class that is also named `HlmToggle`. Files named `hlm-*` and known helm copies are skipped.
   - Outside this change (read): the 1.x dialog, sheet, drawer and alert dialog triggers also had a `type` input. This finding does not cover them, and the dialog and drawer maps have no row for it.

8. **`libs/helm/trace/src/lib/hlm-trace-collapsible-trigger.ts:14` passes `inputs: ['type']` to `BrnCollapsibleTrigger`**
   - It is correct today, because it uses the 1.x library. A directive of the same shape on the 2.0 trigger throws NG0311 (confirmed).
   - Trace also uses `expanded` and `BrnCollapsibleContent`, which 2.0 does not have, so it needs its own change anyway. Its CLI template is the same.

9. **Small test gaps.** No test in the patch changes a bound type later, or sets `nativeButton=false` on a real button. `hlmAlertDialogCancel` is tested with `[attr.type]` but not with `[type]`. All three work in my probe.

## Your questions

- **Does the app's type win?** Yes, on all nine parts and on `hlmBtn`.
  - I tried static, `[type]`, `[attr.type]`, and static `reset` with `[attr.type]`. I ran each part alone, with `brnButton`, with `hlmBtn` and with a collapsible trigger on the same element, except a few alert dialog combinations. The type and the real form submit matched each time.
  - Later changes follow: `button`, `submit`, `null`, `undefined`. `null` leaves a button that submits, as before.
  - On base, the first `[attr.type]` value was lost on all nine parts, so the fix is real.
  - `brnButton` with `hlmBtn` on one element throws NG0309, before and after the patch.
- **The user's own directive:** a type set in its `host` (static, `[type]` or `[attr.type]`) wins on every part.
- **`createComponent`:** gives `button`, and keeps the `submit` of an existing host element. On base that `submit` was lost.
- **Server rendering:** `brnButton` with none, static, `[type]` and `[attr.type]`, and `brnToggle` with `[type]`, all render the right type.
- **Helm parts left without a type:** none found. The only `*-next` helm parts on the 1.x `HlmButton` are the alert dialog action and cancel, and the message scroller button.
  - The action calls the function itself, cancel gets it from `BrnAlertDialogClose`, and the message scroller button gets a static type from its brain part.
  - `hlm-accordion-trigger` keeps its own `type` input and passes it to its inner button. That works.
- **Leftover readers of the removed inputs or types:** none in code. `BrnButtonType`, `BrnToggleType` and `_marks().type` are gone from `libs`, `apps` and `tools`. What is left is in findings 1 and 2.
- **Model of the button:** the field is gone from the marks, the attributes and the exports. The view tests still check role, tab index and disabled state for each of the four hosts.
- **Changed tests:** no assertion was lost without a replacement. The removed `type` checks of the view are covered on the real element by `ng-btn-8`, `ng-btn-9` and the parts spec. The parts spec is stricter now: it has no exceptions left, and the tabs trigger is tested with `submit` too.
- **Migration rows:** the four rows are true about 1.x and 2.0, except for `[attr.type]` in finding 3. The changed sentence in `button-1x.json` is true.

## What I ran

| Check                                                                                        | Result                                           |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Parts spec in `libs/brain/core`                                                              | 97 passed                                        |
| `button-next` in brain                                                                       | 200 passed, twice on base and twice on the patch |
| `toggle-next` in brain                                                                       | 81 passed                                        |
| Hydration specs, including the two regenerated pages                                         | 37 passed                                        |
| Server specs of accordion, collapsible, navigation menu, toggle group, dialog, tabs, popover | 24 passed                                        |
| Helm button, alert dialog, toggle, toggle group, collapsible                                 | 77 passed                                        |
| CLI specs for removed names and button type                                                  | 149 passed                                       |
| Migration docs `--check`                                                                     | up to date                                       |
| Strict template compile of the ten affected helm entry points                                | no errors                                        |

- **One unexplained failure.** "should not set data-focus-visible when focused by a pointer" in `brn-button-ng-primitives.spec.ts` failed once: the button had no focus after the click.
  - That was in a mixed run where other files failed to load because of my narrowed test config. It then passed in five further runs on the patch and five on base.
  - There was no recording to read, so I do not know the cause. I saw no link to this change.
- **Not run:** the docs snapshot test, the full `tabs-next` browser specs, the full ratchet, lint and builds. I only read the snapshot diff: it removes the `type` entries and nothing else.

## Checklist

1. Stored state outside the model: none found. The helper reads the attribute once in the constructor and keeps nothing.
2. Re-derived modes: none found.
3. Untrue events: none found. The patch sends no new event.
4. Intercepted outputs: none found.
5. Undecided pairs: none found. No new state kind or event type.
6. Coordination outside a model: none found.
7. Ratchet: none found. The patch touches nothing under `tools/ratchet`. The explicit-state rules on the changed brain files give four errors, all in the navigation menu trigger, and the same four on base.

**Final verdict: ready**, once findings 1 to 3 are fixed. None of them changes behaviour.

---

## Second look

The same agent, after the fixes. Its text follows unedited, again without one last line it marked as private: it was about its working files.

---

explicit-state: pass

Second look at `claude/helper38-type-binding` up to `780e68a9e`. The three code commits hold the same changes as the patch I reviewed.

## Earlier findings

| Finding                                         | State        | Seen                                                                                                                                                        |
| ----------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Unused `brnTabsNativeButton`                 | Fixed        | No mention is left under `libs`.                                                                                                                            |
| 2. Text and test titles about the removed input | Fixed        | `ng-btn-8` and `ng-tgl-3` have the new title in the trace and in the spec. Only the quotes of 1.x titles still say "type input".                            |
| 3. `[attr.type]` in the four rows               | Fixed        | The rows now say that 1.x overwrote it at first and that it works now, which matches what I measured. The migration docs check says "up to date".           |
| 4. `[type]` taken by another directive          | Fixed        | The rows say it does not reach the button.                                                                                                                  |
| 5. `nativeButton=false` on a real button        | Fixed        | The new test expects `button`, or `submit` when the app writes it. It passes.                                                                               |
| 9. Test gaps                                    | Partly fixed | `nativeButton=false` and `[type]` on `hlmAlertDialogCancel` are tested now. A bound type that changes later still has no test. It worked in my first probe. |

**Base UI for note 5** (read in 1.10.0, not run): `internals/useRenderElement.mjs:143` writes `type: "button"` before the props, on each `button` it creates itself. So a Base UI button with `nativeButton={false}` and no `render` prop also gets `type="button"`, and a type the app gives wins. The patch matches that. An element passed through `render` is cloned and does not go through that line.

## New rows: `trigger-type-input` in the dialog, sheet and drawer maps

True for 1.x and 2.0. I rendered the brain and helm triggers of dialog, alert dialog, sheet and drawer:

| Version        | No type  | `type="submit"` | `[type]="'submit'"` | `[attr.type]="'submit'"` |
| -------------- | -------- | --------------- | ------------------- | ------------------------ |
| 1.x, all eight | `button` | `submit`        | `submit`            | `button`                 |
| 2.0, all eight | `button` | `submit`        | `submit`            | `submit`                 |

All eight have the `type` input in 1.x. In 2.0, `inputs: ['type']` on each of the four helm triggers throws NG0311, so the step in the rows is needed.

## The finding

- I ran the health check on a workspace with one file per trigger. With brain 2.0 it reports all eight, each once and on the right line. With brain 1.11 it is skipped.
- Nothing wrong was reported for a trigger with only `inputs: ['id']`, for a user's own directive with `type` beside it, or for `type` and `[type]` in a template.
- The popover triggers are not reported, as you wrote down.

## Tests run

| Check                                                 | Result     |
| ----------------------------------------------------- | ---------- |
| Brain `button-next` and `toggle-next`                 | 282 passed |
| Helm `button-next`                                    | 15 passed  |
| CLI removed names, button type and applied migrations | 182 passed |

I did not run lint, builds, the full suites or the docs snapshot test. The one-time focus failure from my first review did not come back.

**New findings:** none.

**Verdict: ready.**

---

## To continue from here

- **Last gated sha:** `3871b6d8d`: lint, typecheck, format, commitlint, cli 2269, brain tabs, button and type specs 3288, tools with the docs snapshot, helm baseline, ratchet, ratchet tests 88, fence 654, migration tests, migration docs, stories, parity. The commit with this section changes only this file.
- **Waits on:** `claude/helper38-part-type`, which waits on PR 264. Waiting on this one: static-type.
- **Review:** pass and ready, twice, the second time with no new findings. Both texts are above.
- **Checks not run:** the other brain suites and the full helm suite in the last round, builds, e2e.

### Next three steps

1. Wait until part-type is merged, then merge main (it was `468b22019`, and this branch holds `4a891ff40`).
2. Run the gate again and open the pull request with the body below.
3. Go on with `claude/helper38-static-type`.

### Open with the owner

- **Two real-app tests** on Verdin-CMS/verdin and notbs-org/core still need the owner's yes. They would be attached read-only and tested on local copies: read their scripts first, stop if private packages are needed, push, post and commit nothing of theirs. The plan is on the branch `claude/helper38-two-apps-plan`.
- **The test case "the same on an input group button"** in `tooltip-2-rewrite.spec.ts` blocks a rewrite that would convert up to 17 more tooltips in localess. Changing it needs the owner's yes.
- **Inputs of the CLI tests** (owner question 16). The CLI specs read `libs/brain` and `libs/helm`, but `nx affected` skips them when only those folders change, and a cached pass stays valid. Proposed, not committed and not tried, in `libs/cli/project.json`:

```diff
 		"test": {
 			"executor": "@nx/vitest:test",
+			"inputs": [
+				"default",
+				"^production",
+				"{workspaceRoot}/libs/brain/**/*",
+				"{workspaceRoot}/libs/helm/**/*"
+			],
 			"outputs": ["{workspaceRoot}/coverage/{projectRoot}"],
```

### Pull request body, ready to paste

```markdown
## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [x] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

- [x] Bugfix
- [ ] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [x] accordion
- [ ] alert
- [x] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [x] button
- [ ] button-group
- [ ] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [x] collapsible
- [ ] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [ ] date-picker
- [x] dialog
- [ ] empty
- [x] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [x] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [x] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [x] tabs
- [ ] textarea
- [x] toggle
- [x] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [x] cli
- [ ] mcp

## What is the current behavior?

Nine 2.0 parts bind the `type` of the button themselves. `[attr.type]` of the app loses on them, `[type]` loses on the triggers of navigation menu and tabs, and a static `type="submit"` loses on the tabs trigger.

## What is the new behavior?

The type the app writes wins on all of them: they use `brnDefaultButtonType()` and have no `type` input any more. `BrnButtonType` and `BrnToggleType` are gone. The CLI has rows for the removed inputs and reports code that still uses them, also for the 1.x triggers of dialog, alert dialog, sheet and drawer.

## Does this PR introduce a breaking change?

- [x] Yes
- [ ] No

Code that uses the input as an input breaks: `inputs: ['type']` in a `hostDirectives` entry, `setInput('type', ...)`, `inputBinding('type', ...)` and `trigger.type()`. In a template `type`, `[type]` and `[attr.type]` work. `[type]` on an element without that property, as a `div`, is an error now.

## Other information

Explicit-state review: pass, verdict ready, no new findings in the second look. Texts are in `.agents/handoff/claude-helper38-type-binding.md`.

1. One unexplained failure: in one mixed run of the reviewer, "should not set data-focus-visible when focused by a pointer" (`brn-button-ng-primitives.spec.ts`) failed once, with no focus after the click. There is no recording, so the cause is unknown. It passed in ten runs after.
2. The code finding does not cover `BrnPopoverTrigger` and `HlmPopoverTrigger`. The row `trigger-type` of `popover-1x.json` speaks of templates only.
3. Step for the move of trace to 2.0: take `type` out of the inputs in `libs/helm/trace/src/lib/hlm-trace-collapsible-trigger.ts:14`.
```
