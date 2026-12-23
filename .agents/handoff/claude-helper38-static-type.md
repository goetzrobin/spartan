# The parts with a static type use the shared function

Branch `claude/helper38-static-type`, on `claude/helper38-type-binding` `3871b6d8d`.

## What changes for an app

17 parts wrote `type: 'button'` as a static host attribute. They call `brnDefaultButtonType()` in the constructor now, as the other button parts do.

In a template nothing changes: `type`, `[type]` and `[attr.type]` of the app won before, and they win now. This was checked for all 17 before the change. Three narrower cases change:

| Case                                                                                                   | Static host type              | Function |
| ------------------------------------------------------------------------------------------------------ | ----------------------------- | -------- |
| A directive of the app on the same button, with `type: 'submit'` in its host, imported before the part | `button`                      | `submit` |
| The same directive, imported after the part                                                            | `submit`                      | `submit` |
| The part as a host directive on a link                                                                 | the link gets `type="button"` | no type  |
| `createComponent` with the part on an existing button that has the type submit                         | `button`                      | `submit` |

So the gain is small: the result no longer depends on the order of the imports, and there is one way for all parts. The earlier handoff gave only the second reason.

## The parts

Checkbox button, radio button, switch button, select trigger, date picker trigger, calendar (day, month cell, year cell, view trigger, previous month, next month), message scroller button, questionnaire (next, previous, skip), toast (action, close).

The last two rows were measured on a test directive, not on each part.

## Not changed

| Part                                                              | Why                                                                                                                                |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `BrnAutocompleteClear`, `BrnAutocompleteTrigger`                  | after `claude/helper31-autocomplete-anchor` is merged, as agreed with helper31, with a test of the server HTML of the clear button |
| `BrnDatePickerClear`                                              | helper34 adds the call in their next unit                                                                                          |
| `BrnComboboxTrigger`, `BrnComboboxClear`, `BrnComboboxChipRemove` | helper33 and helper36 agreed; not converted yet, see the next steps                                                                |
| `BrnTabsPaginator`                                                | as above                                                                                                                           |

They keep the static type. The spec over all parts still accepts a static type for them; that exception goes when the last one moves.

## Tests

- `brn-default-button-type-parts.spec.ts`: a place in a form for each of the 17, and a new case for every part, "keeps the type of a directive of the user". Red first: exactly the 17 failed, the parts that already used the function passed.
- `brn-select-trigger-type.spec.ts`, asked for by helper32: a select trigger with `type="submit"` keeps it, opens on a click and submits the form.

---

## To continue from here

- **Last gated sha:** none. The tip is work in progress. The last gated state below it is `3871b6d8d` of type-binding.
- **Waits on:** `claude/helper38-type-binding`, then `claude/helper31-autocomplete-anchor` for the two autocomplete parts.
- **Review:** not reviewed yet.
- **Checks not run:** lint and the type check outside the push hook, ratchet after the change (before it: every count at its baseline), calendar, date picker, form control and field suites, helm, cli, docs snapshot, parity, builds, e2e.

Run on the 17 parts, passed: `brn-default-button-type` 200 (before the four places named below were added), select 6684, checkbox 702, radio group 762, switch 199, message scroller 476, toast 943. Questionnaire: 505 passed and 3 stored server pages differed only in the order of the attributes. They were regenerated, and that spec passes.

**Known red:** the parts spec has places for `BrnComboboxTrigger`, `BrnComboboxClear`, `BrnComboboxChipRemove` and `BrnTabsPaginator` already, but these four still have the static type. That spec was not run since. "keeps the type of a directive of the user" should fail for them until step 1 is done. The place of the chip remove button and of the paginator may need a change, because a part that prevents the default or is disabled does not submit.

### Next three steps

1. Move the last four parts. helper33 and helper36 agreed. In `brn-combobox-trigger.ts` and `brn-tabs-paginated-parts.ts` the call goes into the constructor that is there. helper33 will add another constructor call to `BrnComboboxClear`: keep both.
2. Run the parts spec, the suites of the changed libraries and the ratchet, then have a fresh agent do the explicit-state review.
3. Merge main, run the gate, tick the review in the body below and open the pull request after type-binding.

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
- [ ] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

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

These parts use `brnDefaultButtonType()` as the other button parts do. The type of the app wins in any order of the imports, a part used as a host directive on a link writes no type, and `createComponent` keeps the type of an existing button. Nothing changes in a template.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

## Other information

Explicit-state review: TO DO before opening.

Not in here: the two autocomplete parts, which wait for the anchor branch of autocomplete, and `BrnDatePickerClear`, which gets the call in a unit of the date picker. Combobox and tabs are ticked for the last step, which is not done yet.
```
