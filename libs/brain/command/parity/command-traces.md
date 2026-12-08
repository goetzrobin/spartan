# Command traces

Neither upstream library has a command menu:

- Base UI, commit c89b313, has no command component. Its combobox and autocomplete are other primitives.
- ng-primitives, commit 9c4c57d, has no command component. Its `listbox` and `combobox` are other primitives with their own selection model; they are not inventoried here.
- Not inventoried: `cmdk`, which shadcn uses. It is not checked out here.
- 1.x tests of the command, commit 1018df53. Ids `old-cmd-<n>`, in the last part.

So this file lists our own behaviour (`libs/brain/command`, `libs/helm/command`), ids `cmd-<n>`, from what the code does today. `brnCommand` holds a search signal and a CDK `ActiveDescendantKeyManager`; `brnCommandInput` is a combobox that filters the items and moves the active item; `brnCommandItem` is an option button.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour and no test proves it. The missing test follows.

Every test here runs in a browser, so the layer is always `browser`.

Spec files: `hlm-command-dialog.spec.ts` in `libs/helm/command/src/lib`, and the e2e specs in `apps/ui-e2e/src/command`. The two long e2e titles are shortened here to their first line.

# Our own traces

## Filtering and the active item

1. `cmd-1` **the first item is active when the command renders** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Click on billing should select billing)". command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Arrow up should skip disabled search emoji and select calendar)".
2. `cmd-2` **typing filters the items by value, ignoring case, and hides the others** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Click on billing should select billing)". command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Arrow up should skip disabled search emoji and select calendar)".
3. `cmd-3` **when the active item is filtered out, or the search is cleared, the first visible item becomes active** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Click on billing should select billing)". command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Arrow up should skip disabled search emoji and select calendar)".
4. `cmd-4` **a press on an item makes it active** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Click on billing should select billing)".
5. `cmd-5` **ArrowDown and ArrowUp move the active item and skip disabled items** (browser; covered)
   command--default.spec.ts: "first option should be selected by default. Typing bil, should show and select only billing (… Arrow up should skip disabled search emoji and select calendar)".
6. `cmd-6` **Home and End go to the first and last item, and the arrows wrap** (browser; gap)
   `withHomeAndEnd()` and `withWrap()` on the key manager. No test.
7. `cmd-7` **Enter emits `selected` on the active item** (browser; gap)
   No test.
8. `cmd-8` **a group hides when none of its items match, and separators hide while searching** (browser; gap)
   `data-hidden` on the group and the separator. No test.
9. `cmd-9` **the empty template shows when no item matches** (browser; gap)
   `*brnCommandEmpty`. No test.
10. `cmd-10` **a custom filter function decides which items match** (browser; gap)
    The `filter` input, or `provideBrnCommandConfig`. No test.
11. `cmd-11` **keyboard moves scroll the active item into view; hover does not** (browser; gap)
    No test.

## Accessibility

12. `cmd-12` **the input is a combobox that controls the listbox and points at the active option; the page has no violations** (browser; covered)
    command--default.spec.ts: "Input, list, and items should be accessible and have no WCAG A/AA violations.".
13. `cmd-13` **a disabled command disables the input and its items** (browser; gap)
    `disabled`, or `setDisabledState` from a form. No test.

## Forms and dynamic items

14. `cmd-14` **the search can be bound with a reactive form, ngModel or a value, and filters the items** (browser; covered)
    command--dynamic.spec.ts: "should show items based on input value without error. (reactive form)". command--dynamic.spec.ts: "should show items based on input value without error. (direct value binding)". command--dynamic.manual.spec.ts: "should show items based on input value without error. (ngModel)".
15. `cmd-15` **items added from the search keep the active item on a visible match** (browser; covered)
    command--dynamic.manual.spec.ts: "should show items based on input value without error. (ngModel)".

## Command dialog

16. `cmd-16` **the command dialog emits `closed` once the dialog has closed, after its exit animation** (browser; covered)
    hlm-command-dialog.spec.ts: "emits closed once the dialog has closed". hlm-command-dialog.spec.ts: "emits closed only after the exit animation has finished".

## 1.x

Every 1.x test of the command, once, under its spec file, with its title word for word. The command is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/helm/command/src/lib/hlm-command-dialog.spec.ts

1. `old-cmd-1` **emits closed once the dialog has closed** (browser)
2. `old-cmd-2` **emits closed only after the exit animation has finished** (browser)

### apps/ui-e2e/src/command/command--default.spec.ts

1. `old-cmd-3` **first option should be selected by default.** (browser)
   The title runs over several lines: "first option should be selected by default.", "Typing bil, should show and select only billing", "Typing BIL, should show and select only billing", "Typing ca should show calendar and calculator and select calendar because it comes first", "Typing CA should show calendar and calculator and select calendar because it comes first", "Click on billing should select billing".
2. `old-cmd-4` **first option should be selected by default.** (browser)
   The title runs over several lines: "first option should be selected by default.", "Typing bil, should show and select only billing", "Typing BIL, should show and select only billing", "Typing ca should show calendar and calculator and select calendar because it comes first", "Typing CA should show calendar and calculator and select calendar because it comes first", "Arrow down on billing should select billing", "Arrow up to calculator should select calculator", "Arrow up should skip disabled search emoji and select calendar".
3. `old-cmd-5` **Input, list, and items should be accessible and have no WCAG A/AA violations.** (browser)

### apps/ui-e2e/src/command/command--dynamic.manual.spec.ts

1. `old-cmd-6` **should show items based on input value without error.** (browser)

### apps/ui-e2e/src/command/command--dynamic.spec.ts

1. `old-cmd-7` **should show items based on input value without error.** (browser)
   In `command › dynamic with reactive form`, line 9.
2. `old-cmd-8` **should show items based on input value without error.** (browser)
   In `command › dynamic with direct value binding`, line 29.
