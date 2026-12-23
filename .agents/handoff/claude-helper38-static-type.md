# The parts with a static type use the shared function

Branch `claude/helper38-static-type`, on `claude/helper38-type-binding` `ec74168f4`, which holds main `482e2bdd0`.

## What changes for an app

21 parts wrote `type: 'button'` as a static host attribute. They call `brnDefaultButtonType()` in the constructor now, as the other button parts do.

In a template nothing changes: `type`, `[type]` and `[attr.type]` of the app won before, and they win now. This was checked before the change for the first 17. Three narrower cases change:

| Case                                                                                                   | Static host type              | Function |
| ------------------------------------------------------------------------------------------------------ | ----------------------------- | -------- |
| A directive of the app on the same button, with `type: 'submit'` in its host, imported before the part | `button`                      | `submit` |
| The same directive, imported after the part                                                            | `submit`                      | `submit` |
| The part as a host directive on a link                                                                 | the link gets `type="button"` | no type  |
| `createComponent` with the part on an existing button that has the type submit                         | `button`                      | `submit` |

So the gain is small: a type in the `host` of an app directive no longer depends on the order of the imports, and there is one way for all parts. The earlier handoff gave only the second reason.

## The parts

Checkbox button, radio button, switch button, select trigger, date picker trigger, calendar (day, month cell, year cell, view trigger, previous month, next month), message scroller button, questionnaire (next, previous, skip), toast (action, close), combobox (trigger, clear, chip remove), tabs paginator.

The last two rows were measured on a test directive and by the reviewer on the select trigger, not on each part. All rows are about a type in the `host` of the directive. A directive that writes the type in its constructor only when there is none now depends on the order: before the part it wins, after it the part wins. Before, the part won both times.

## Not changed

| Part                                             | Why                                                                                                                                |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `BrnAutocompleteClear`, `BrnAutocompleteTrigger` | after `claude/helper31-autocomplete-anchor` is merged, as agreed with helper31, with a test of the server HTML of the clear button |
| `BrnDatePickerClear`                             | helper34 adds the call in their next unit                                                                                          |

They keep the static type. The spec over all parts still accepts a static type for them; that exception goes when the last one moves.

## Tests

- `brn-default-button-type-parts.spec.ts`: a place in a form for each of the 21, and a new case for every part, "keeps the type of a directive of the user". Red first for the first 17: exactly those failed, and the parts that already used the function passed. The combobox parts and the tabs paginator were moved later, without a red run of their own.
- `BrnComboboxChipRemove` is pressed with a real pointer in the spec, because the part takes a click from code as a key press and prevents its default. An earlier version of the spec and of this file said that it never submits. That was wrong.
- A real part, the select trigger, as a host directive on a link: no type.
- `brn-select-trigger-type.spec.ts`, asked for by helper32: a select trigger with `type="submit"` keeps it, opens on a click and submits the form.

## Review

A fresh agent reviewed `44b7ad478`. Its text follows unedited, without one last line it marked as private: it was about its working files and the names in this file. It has not seen the fixes.

---

explicit-state: pass

Review of `ec74168f4..44b7ad478` (parts with a static type use `brnDefaultButtonType()`). The production code does what it claims. One test expectation and the handoff sentence behind it are wrong and should be fixed before the pull request opens. The pass covers only the explicit-state checklist.

## Findings

### Should fix

**1. `BrnComboboxChipRemove` with `type="submit"` does submit the form on a real mouse click. The spec and the handoff say it does not.** Confirmed.

- Where: `libs/brain/core/src/helpers/brn-default-button-type-parts.spec.ts:80` (`submits: 0`) and its comment at line 49; `.agents/handoff/claude-helper38-static-type.md:38`.
- Input: a chip remove button with `type="submit"` in a form, pressed in three ways. The results are the same before and after the change:

| Press                                  | Submits | Default of the click prevented            |
| -------------------------------------- | ------- | ----------------------------------------- |
| Real pointer click (`userEvent.click`) | 1       | no                                        |
| Focus and Enter                        | 0       | not observed: no click reached the button |
| `element.click()` from code            | 0       | yes                                       |

- Cause: `onClick` treats `event.detail === 0` as keyboard. In `model/brn-combobox-removal.ts:79`, keyboard gives `BRN_COMBOBOX_CONSUMED` (prevents the default) and pointer gives `BRN_COMBOBOX_STOPPED` (only stops propagation). The spec presses with `.click()`, whose detail is 0, so it takes the keyboard path.
- The entry weakens no existing assertion, because this part had no place in the spec before. But it records the result of a synthetic click as the behaviour of the part.
- The handoff also reports a difference from Base UI that a pointer click does not have. Read in the Base UI source: its click handler does not prevent the default either.
- What it should be: press this part with a real pointer and expect 1. Then drop `submits`, or keep it only for a separate keyboard or `.click()` case with a correct comment. Correct line 38 of the handoff.

### Notes

**2. "The type of the app wins in any order of the imports" holds only for a type in the directive's `host`.** Confirmed on `BrnSelectTrigger`.

- Where: handoff lines 18 and 187.
- Input: an app directive whose constructor runs `if (!element.hasAttribute('type')) element.setAttribute('type', 'submit')`.

| Import order              | Before the change | After the change |
| ------------------------- | ----------------- | ---------------- |
| Directive before the part | `button`          | `submit`         |
| Directive after the part  | `button`          | `button`         |

- For this kind of directive the result did not depend on the order before, and now it does. In the same way, a directive constructed before the part no longer sees `type="button"` when it reads the attribute.
- This is narrow and needs no code change. The handoff and the pull request body should say "a type in the `host` of an app directive".

**3. The "sets none on a link" check proves nothing for these 21 parts.** Read; the console errors were seen in the run.

- Where: `brn-default-button-type-parts.spec.ts:251`.
- All 21 selectors are `button[...]`, so on an `<a>` the part is never created. The three calendar cells that take a binding log NG0303 there.
- The link claim itself is true. `BrnSelectTrigger` as a host directive on an `<a>` gave `type="button"` before and gives no type now (confirmed).
- What it should be: one case with a real part as a host directive on a link, or a sentence in the handoff that the per-part test does not cover it.

## Claims checked

| Claim                                                                        | Result                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A type written or bound in a template is unchanged                           | Holds. On the select trigger, `[attr.type]="null"`, `[type]="undefined"` and an empty `type` give the same result before and after (confirmed). The parts spec covers `type`, `[type]` and `[attr.type]` with `submit` for every part. |
| An app directive with `host: { type: 'submit' }` wins in either import order | Holds. Imported before the part: `button` before, `submit` now. Imported after: `submit` both times (confirmed on the select trigger).                                                                                                 |
| No type on a link                                                            | Holds (confirmed on the select trigger as a host directive).                                                                                                                                                                           |
| `createComponent` keeps the type of an existing button                       | Holds. `button` before, `submit` now (confirmed on the select trigger).                                                                                                                                                                |

## Risks looked at, no problem found

- **Server HTML:** 14 of the 21 parts were rendered on the server and all have `type="button"`: select trigger, the three combobox parts, calendar day, previous, next and view trigger, date picker trigger, message scroller, checkbox, switch, radio, tabs paginator. Month cell, year cell and the two toast buttons were not rendered there. The questionnaire buttons have the type in their stored server pages.
- **Hydration:** an existing attribute makes the function return early. The questionnaire hydration spec passes. Its three stored pages differ from the old ones only in the order of attributes (compared after sorting them).
- **Host directive on a button:** gets `type="button"` (confirmed on the select trigger).
- **Constructors:** none returns before the call. Where a field throws first, such as a chip remove outside a chip, creating the directive fails as it did before.
- **Imports:** no model file changed. All 11 libraries already imported values from `@spartan-ng/brain/core`, and non-spec core code imports only `core/pure`, so there is no new dependency direction or cycle.
- **CLI:** `button-type-2.ts` needs no change. Its spec finds typed parts by the static attribute or by `brnDefaultButtonType()` in the class body. Read, not run.
- **Helm and docs:** no 2.0 helm part has a static `type: 'button'` in its host, and my search found no docs page that relies on it.
- **Parts left static:** the only 2.0 brain parts that still have a static `type: 'button'` are the three the handoff names.

## What I ran

In a detached worktree, now removed, one file at a time:

- `brn-default-button-type-parts.spec.ts`: 213 passed.
- `brn-questionnaire.hydration.spec.ts`: 10 passed.
- A temporary browser probe of 13 cases, on the new code and again with the old select and combobox sources: 13 passed each time.
- A temporary server probe of 9 cases: 9 passed.

Not run: lint, type check, ratchet, format, the full component suites, helm, CLI, docs snapshot, parity, builds, e2e. I did not repeat the red run or the suite counts in the handoff.

## Checklist

1. **Stored state outside the model:** none found. The function reads the `type` attribute once, at construction, and keeps nothing.
2. **Re-derived modes:** none found.
3. **Untrue events:** none found. No event was added or changed.
4. **Intercepted outputs:** none found.
5. **Undecided pairs:** none found. No new state kind or event type.
6. **Coordination outside a model:** none found.
7. **Ratchet:** none found in the diff. No baseline, allowlist or lint file changed, no `eslint-disable` was added, and no existing assertion was removed. The ratchet itself was not run.

## Verdict

The code change is sound and I found no regression in it. Fix finding 1 in the spec and the handoff before opening the pull request, and narrow the wording in finding 2. Finding 3 is optional.

---

## To continue from here

- **Last gated sha:** `18bdb2e76`, with main `482e2bdd0` in it: lint, typecheck, format, commitlint, cli 2269, tools with the docs snapshot, helm baseline, ratchet, ratchet tests 88, fence 654, migration tests, migration docs, stories, parity, and the brain suites named below. Only handoff files changed since.
- **Waits on:** `claude/helper38-type-binding`, then `claude/helper31-autocomplete-anchor` for the two autocomplete parts.
- **Review:** pass. Finding 1 is fixed as it asks, 2 is in the wording, 3 has a test.
- **Checks not run:** form control and field suites, the full helm suite, builds, e2e.

Run, passed: combobox 4187, calendar 4168, tabs 3262, date picker 886, questionnaire 508, `brn-default-button-type` 217 with all 21, select 6684, checkbox 702, radio group 762, switch 199, message scroller 476, toast 943. The three stored server pages of the questionnaire changed only in the order of the attributes.

### Next three steps

1. Merge main when type-binding is merged, and run the gate again.
2. Open the pull request with the body below.
3. Move the two autocomplete parts when the anchor branch is merged.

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

- [ ] Bugfix
- [ ] Feature
- [ ] Code style update (formatting, local variables)
- [x] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [x] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [x] checkbox
- [ ] code-block
- [ ] collapsible
- [x] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [x] date-picker
- [ ] dialog
- [ ] empty
- [ ] dropdown-menu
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
- [x] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [x] questionnaire
- [x] radio-group
- [ ] resizable
- [ ] scroll-area
- [x] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [x] sonner
- [ ] spinner
- [x] switch
- [ ] table
- [x] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [ ] cli
- [ ] mcp

## What is the current behavior?

Some 2.0 parts write `type: 'button'` as a static host attribute. In a template the type of the app wins, but a directive of the app with `type: 'submit'` in its host loses when it is imported before the part.

## What is the new behavior?

These parts use `brnDefaultButtonType()` as the other button parts do. A type in the `host` of an app directive wins in any order of the imports, a part used as a host directive on a link writes no type, and `createComponent` keeps the type of an existing button. Nothing changes in a template.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

## Other information

Explicit-state review: pass by a fresh agent. Its one finding to fix, a wrong expectation in the spec, is fixed. The text is in `.agents/handoff/claude-helper38-static-type.md`.

Not in here: the two autocomplete parts, which wait for the anchor branch of autocomplete, and `BrnDatePickerClear`, which gets the call in a unit of the date picker.
```
