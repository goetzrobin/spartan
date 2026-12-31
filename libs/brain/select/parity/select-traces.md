# Select traces

Sources, each test listed once:

- Base UI `packages/react/src/select`, commit 37df60d (v1.10.0), with the shared suites its tests call (`packages/react/test`). Ids `sel-<n>`.
- ng-primitives `packages/ng-primitives/select` and `packages/ng-primitives/listbox`, commit 9c4c57d. Ids `ngsel-<n>` for the select, `nglb-<n>` for the listbox.
- Our own Angular cases: ids `selng-<n>`.
- 1.x tests of the select, commit 1018df53. Ids `old-sel-<n>`, in the last part.

The select (`libs/brain/select`) is the older primitive: `BrnSelect` (single) or `BrnSelectMultiple` sits on `BrnPopover` from `libs/brain/popover` (the CDK overlay), and the CDK `ActiveDescendantKeyManager` moves the active option. DOM focus stays on the trigger; the active option is named by `aria-activedescendant`. It is not on the new popover engine, so no trace here is `shared` with `libs/brain/popover-next`.

ng-primitives' listbox is listed here: a listbox with a trigger is the select pattern, and our select's list (`brnSelectList`, `role="listbox"`) is the only listbox spartan has. ng-primitives' own select does not use its listbox.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. A line after it says how ours differs, where it does.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the behaviour cannot exist here, or spartan deliberately does not offer it. The reason follows.
- **react-only**: the test is about React itself.

Layers: **browser** (real DOM) for every trace; the select has no model or overlay tree. **server** for server rendering.

Spec files: `brain` is `libs/brain/select/src/lib/brn-select.spec.ts`, `trigger` is `brn-select-trigger.spec.ts` next to it; `helm keyboard`, `helm form`, `helm placeholder` and `helm aria-invalid` are `hlm-select-keyboard.spec.ts`, `hlm-select-form.spec.ts`, `hlm-select-placeholder.spec.ts` and `hlm-select-aria-invalid.spec.ts` in `libs/helm/select/src/lib/__tests__`; `e2e` is `apps/ui-e2e/src/select/select.spec.ts`, `e2e manual` is `select.manual.spec.ts` and `e2e name` is `select-name.spec.ts` next to it.

A family (`describe.for`, `it.each`) is one line. "Reading" means I read our code and ran no test.

# Base UI select tests

## SelectFilterParts.test.tsx

1. `sel-1` **throws when <Select.$part> is rendered without a filter provider** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "throws when %s is rendered without a filter provider".
   Changed upstream in v1.10.0: the expected error message lost its `Base UI: ` prefix. The behaviour is the same.
2. `sel-2` **throws when a filter part renders in a plain select** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "throws when a filter part renders in a plain select".
   Changed upstream in v1.10.0: the expected error message lost its `Base UI: ` prefix. The behaviour is the same.

## SelectFilterRoot.screenReaderPress.test.tsx

1. `sel-3` **opens the popup, focuses the input, and highlights the first option** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-4` **does not highlight an option after an ordinary mouse press** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-5` **selects an unhighlighted option pressed from the screen reader cursor** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

## SelectFilterRoot.test.tsx

1. `sel-6` **resolves a function className on the list alongside scroll arrows** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-7` **does not restore a toggled highlight once a controlled query that ignored the clear empties** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### semantics

1. `sel-8` **renders a combobox trigger that opens a dialog with a searchbox and a listbox** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "renders a combobox trigger that opens a dialog with a searchbox and a listbox".
2. `sel-9` **names the trigger with its label only** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "names the trigger with its label only".
3. `sel-10` **keeps an explicit trigger label** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "keeps an explicit trigger label".
4. `sel-11` **marks the trigger, not the listbox, as required** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "marks the trigger, not the listbox, as required".
5. `sel-12` **marks the list multiselectable in multiple mode** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "marks the list multiselectable in multiple mode".
6. `sel-13` **ignores alignItemWithTrigger** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "ignores alignItemWithTrigger".
7. `sel-14` **leaves a plain select untouched** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "leaves a plain select untouched".
8. `sel-15` **leaves a plain select nested inside the popup unfiltered** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "leaves a plain select nested inside the popup unfiltered".

### filtering

1. `sel-16` **filters the options and shows the empty state** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filtering.spec.ts`: "filters the options and shows the empty state".
2. `sel-17` **matches items on their label** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filtering.spec.ts`: "matches items on their label".
3. `sel-18` **hides a group whose options are all filtered out** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filtering.spec.ts`: "hides a group whose options are all filtered out".
4. `sel-19` **uses a custom filter function** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filtering.spec.ts`: "uses a custom filter function".

### value retention

1. `sel-20` **keeps the selected label while the selected option is filtered out** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-query.spec.ts`: "keeps the selected label while the selected option is filtered out".
2. `sel-21` **keeps every selected value while selected options are filtered out in multiple mode** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-query.spec.ts`: "keeps every selected value while selected options are filtered out in multiple mode".

### closing

1. `sel-22` **closes only the select when Escape is pressed in the input inside a dialog** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-23` **opens at the selected option when reopened during the exit animation** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-24` **does not highlight the selected option during the exit after the query was cleared** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### multiple selection

1. `sel-25` **clears the query after an item press and reports it as an item press** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-26` **keeps the query when the item press clear is canceled** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-27` **highlights an option deselected from the middle of the value once the query clears** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
4. `sel-28` **keeps a whitespace-only query when an option is pressed** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `sel-29` **keeps the toggled item highlighted after the query clears** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
   Title changed upstream in v1.10.0: "keeps the toggled item highlighted after the query clears when `open` is $name" (uncontrolled and controlled).
6. `sel-30` **keeps a toggled null item highlighted after the query clears** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
7. `sel-31` **does not restore the toggled item when the query clears again** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
8. `sel-32` **keeps a deselected item highlighted after the query clears** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### keyboard

1. `sel-33` **highlights the $position option when $key opens the popup** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "highlights the $position option when $key opens the popup".
2. `sel-34` **highlights the first visible option when opened with the keyboard** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "highlights the first visible option when opened with the keyboard".
3. `sel-35` **highlights the selected option when opened with the keyboard** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "highlights the selected option when opened with the keyboard".
4. `sel-36` **highlights the selected option when opened with a pointer** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "highlights the selected option when opened with a pointer".
5. `sel-37` **keeps the input highlighted on a pointer open after keyboard interaction** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "keeps the input highlighted on a pointer open after keyboard interaction".
6. `sel-38` **scrolls the selected option into view on open** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "scrolls the selected option into view on open".
7. `sel-39` **navigates from the first visible option after typing when a value is selected** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "navigates from the first visible option after typing when a value is selected".
8. `sel-40` **returns to the input from the first option on ArrowUp** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "returns to the input from the first option on ArrowUp".
9. `sel-41` **selects the highlighted option with Enter, closes, and returns focus to the trigger** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "selects the highlighted option with Enter, closes, and returns focus to the trigger".
10. `sel-42` **closes on Escape and returns focus to the trigger** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "closes on Escape and returns focus to the trigger".
11. `sel-552` **selects the highlighted option with Enter when `open` is controlled and $name** (browser; gap)
    New upstream since c89b313.
12. `sel-553` **relays ArrowDown on the open trigger to the input when `open` is $name** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "relays ArrowDown on the open trigger to the input when `open` is $name".

### prop: autoHighlight

1. `sel-43` **highlights the first match after typing and keeps the input out of the loop** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-44` **reports the highlighted value and index with the reason for each change** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-45` **reports only the selected option on a keyboard reopen after typing** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
4. `sel-46` **reports the first match once the filtered options settle** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `sel-47` **reports the option that filtering moves into the highlighted index** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
6. `sel-48` **always highlights the first visible option with 'always'** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### prop: readOnly and disabled

1. `sel-49` **does not commit a highlighted option with Enter while read-only** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-50` **disables the filter controls when the root is disabled** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### focus

1. `sel-51` **closes and moves focus past the popup on Tab from a $name select** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-52` **closes and returns focus to the trigger on Shift+Tab from the input** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-53` **keeps focus on the input when the Shift+Tab close is canceled** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
4. `sel-54` **keeps focus on the input when an option is pressed in multiple mode** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-query.spec.ts`: "keeps focus on the input when an option is pressed in multiple mode".

### drag to select

1. `sel-55` **keeps focus on the input after drag-to-select** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### typing on the closed trigger

1. `sel-56` **selects the matching item without opening, like a plain select** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-57` **selects an item the query kept after closing does not match** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-58` **opens with an empty query afterwards** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
4. `sel-59` **does not select a matching item when typing in the input while it animates out** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### disabled options

1. `sel-60` **does not select or close on a click** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-61` **does not select or close on Enter while highlighted** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-62` **filters a disabled option like any other** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### screen reader focus on the list

1. `sel-63` **moves the highlight in place and points the list at it** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-64` **selects the highlighted option with Enter** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-65` **jumps to the first and last options with Home and End** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
4. `sel-66` **selects the highlighted option with Space** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `sel-67` **moves a typed character into the input** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
6. `sel-68` **moves a character typed on a focused option into the input** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
7. `sel-69` **returns focus to the input when the highlight steps out past the first option** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### query lifecycle

1. `sel-70` **keeps externally filtered options while the popup animates out** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-query.spec.ts`: "keeps externally filtered options while the popup animates out".
2. `sel-71` **clears the query when the popup closes** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-query.spec.ts`: "clears the query when the popup closes".
3. `sel-72` **keeps a controlled query across a close** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-query.spec.ts`: "keeps a controlled query across a close".

### forms

1. `sel-73` **serializes the value through itemToStringValue while the selected option is filtered out** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-74` **works inside a Field with the label naming the dialog and the list** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### scroll arrows

1. `sel-75` **hides the down arrow once the filtered list no longer scrolls** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

## SelectGroupLabel.test.tsx

1. `sel-76` **is hidden from the accessibility tree by default** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-group.spec.ts`: "is hidden from the accessibility tree by default".
2. `sel-77` **allows overriding aria-hidden** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-group.spec.ts`: "allows overriding aria-hidden".
3. `sel-78` **throws a descriptive error when rendered outside <Select.Group>** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-group.spec.ts`: "throws a descriptive error when rendered outside <Select.Group>".
   Changed upstream in v1.10.0: the expected error message lost its `Base UI: ` prefix. The behaviour is the same.
4. `sel-79` **removes the group aria-labelledby attribute when unmounted** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-group.spec.ts`: "removes the group aria-labelledby attribute when unmounted".
5. `sel-80` **does not let an older label cleanup clear a newer label** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-group.spec.ts`: "does not let an older label cleanup clear a newer label".
6. `sel-81` **updates explicit and generated ids independently of ref churn** (react-only: ref callbacks and ref churn)
7. `sel-82` **replaces and unregisters its label in Strict Mode** (react-only: Strict Mode)

### prop: render

1. `sel-83` **labels the group with the id of the render element** (react-only: the `render` prop)
2. `sel-84` **does not reference a missing id when the render element removes it** (react-only: the `render` prop)

## SelectGroup.test.tsx

1. `sel-85` **should render group with label** (browser; covered)
   e2e manual: "should be scrollable". The story check in `verifySelectSetup` runs first.
2. `sel-86` **should associate label with group** (browser; covered)
   e2e manual: "should be scrollable". The story check in `verifySelectSetup` runs first.

## SelectItemIndicator.test.tsx

1. `sel-87` **settles out of its transition state after the item is deselected** (browser; covered)
   The check icon of the styled item has no transition state attributes.
2. `sel-88` **mounts only while selected when keepMounted is false** (browser; covered)
   The check icon of `hlm-select-item` is rendered only while the item is selected.
3. `sel-89` **preserves the kept-mounted element across selection changes** (browser; covered)
   No `keepMounted`: the content is destroyed when it closes.
   Changed upstream in v1.10.0: also asserts that the kept-mounted indicator never gets the `hidden` attribute (styles hide it, so they can animate it).
4. `sel-554` **marks its exit transition while the item is deselected** (browser; covered)
   rewrite brn-select-ported-gaps.spec.ts: "marks its exit transition while the item is deselected".

## SelectItemText.test.tsx

1. `sel-90` **throws a descriptive error when rendered outside <Select.Item>** (browser; covered)
   No descriptive error: a part used outside its parent fails with Angular's own injector error, or renders without one.
   Changed upstream in v1.10.0: the expected error message lost its `Base UI: ` prefix. The behaviour is the same.

## SelectItem.test.tsx

1. `sel-91` **treats a null value as an empty selection in multiple mode** (browser; covered)
2. `sel-92` **keeps the selection while grouped items are reordered and inserted** (browser; covered)
3. `sel-93` **should select the item and close popup when clicked** (browser; covered)
   e2e manual: "should close after selecting an option in single mode".
4. `sel-94` **navigating with keyboard should focus item** (browser; not applicable)
   Not applicable: the select keeps DOM focus on the trigger and marks the active option with `aria-activedescendant`; items never take focus.
5. `sel-95` **should select item when Enter key is pressed** (browser; covered)
   helm keyboard: "commits the active value and closes on Enter".
6. `sel-96` **should focus disabled items** (browser)
   Ours skips disabled options while navigating (`skipPredicate`), so a disabled option is never active.
7. `sel-97` **should not select disabled item** (browser; covered)
   e2e: "should not be able to select a disabled option".
8. `sel-98` **should not select disabled item when Enter is pressed** (browser; covered)
   helm keyboard: "does not commit a disabled active option on Enter".
9. `sel-99` **inherits the disabled state from the root** (browser; covered)
   brain: "ignores option clicks after disabling through its %s".
10. `sel-100` **should call onClick exactly once for a regular click** (browser)
11. `sel-101` **should select an unhighlighted item with the mouse** (browser)
12. `sel-102` **should highlight a hovered item and commit it with a mouse click** (browser)
13. `sel-103` **should ignore an unhighlighted item with a generic virtual click** (browser)
14. `sel-104` **should focus the selected item upon opening the popup** (browser)
    Ours makes the selected option active; focus stays on the trigger.
15. `sel-105` **should allow pointer click after a typeahead sequence that ends with Space** (browser)

### quick selection

1. `sel-106` **calls onClick once for a click made after the opening delay** (browser; covered)
2. `sel-107` **should not select an item on quick mouseup when showing a placeholder (no null item)** (browser; covered)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
3. `sel-108` **should not select an unselected item within the selected delay when aligned with the trigger** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-quick-selection-aligned.spec.ts`: "should not select an unselected item within the selected delay when aligned with the trigger".
4. `sel-109` **should call onClick when selecting via drag-to-select (mousedown on trigger, mouseup on item)** (browser; missing feature)
   Open, engine: the release selects the item, but fires no click on it. A click dispatched on the item reaches the overlay tree, which takes it for the click that ends the press (`libs/brain/popover-next/src/lib/model/brn-overlay-press.ts`, `clicked`): it drops the start of the press, and the browser's own click on the body then closes a popover around the select. brn-select-drag-in-popover.spec.ts holds that with a real mouse. The engine has to tell the two clicks apart.
5. `sel-110` **does not fire click handlers on a disabled item during drag-to-select** (browser; missing feature)
   Open with sel-109: no release fires a click yet, so a port of this test could not fail.
6. `sel-111` **should not select a disabled item via drag-to-select** (browser; covered)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
7. `sel-112` **should not select on mouseup that follows a touch interaction** (browser; covered)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
8. `sel-113` **should accumulate drag-to-select movement across items** (browser; covered)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
9. `sel-114` **should select via drag-to-select when hover highlighting is disabled** (browser; covered)
   No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
10. `sel-115` **focuses the selected item after drag-to-select so arrow navigation continues from it** (browser; covered)
    No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
11. `sel-116` **should not treat small pointer movement as drag-to-select** (browser; covered)
    No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
12. `sel-117` **should allow small pointer movement to select after the opening delay** (browser; covered)
    No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
13. `sel-118` **should ignore an opening click that did not start on the item** (browser; covered)
    No drag-to-select: a press that starts on the trigger and ends on an item does not select it; the select opens and selects on `click`.
14. `sel-119` **should not select item when onClick calls preventBaseUIHandler during drag-to-select** (react-only: `event.preventBaseUIHandler`)

### style hooks

1. `sel-120` **should apply data-highlighted attribute when item is highlighted** (browser)
2. `sel-121` **should apply data-selected attribute when item is selected** (browser; covered)
   rewrite brn-select-item.spec.ts: "should apply data-selected attribute when item is selected".

## SelectLabel.test.tsx

### prop: render

1. `sel-122` **labels the trigger with the id of the render element** (react-only: the `render` prop)
2. `sel-123` **does not reference a missing id when the render element removes it** (react-only: the `render` prop)

## SelectPopup.test.tsx

1. `sel-124` **throws a descriptive error when rendered outside <Select.Positioner>** (browser; not applicable)
   Not applicable: there is no Positioner part; the CDK overlay places the content.
   Changed upstream in v1.10.0: the expected error message lost its `Base UI: ` prefix. The behaviour is the same.
2. `sel-125` **keeps arrow keys inside the popup when the trigger lives in a toolbar** (browser; covered)
   rewrite brn-select-toolbar.spec.ts: "keeps arrow keys inside the popup when the trigger lives in a toolbar". The toolbar is a `composite-next` root. Fails when the popup does not stop the key.
3. `sel-126` **moves focus into the items when the boundary item is already highlighted** (browser; not applicable)
   Not applicable: the select keeps DOM focus on the trigger and marks the active option with `aria-activedescendant`; items never take focus.
4. `sel-127` **has aria attributes when no Select.List is present** (browser; covered)
   rewrite brn-select-list.spec.ts: "has aria attributes when no Select.List is present".
5. `sel-128` **places aria attributes on Select.List instead if it is present** (browser; covered)
   rewrite brn-select-list.spec.ts: "places aria attributes on Select.List instead if it is present".
6. `sel-129` **restores transform-related inline styles after measurement** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "restores transform-related inline styles after measurement".
7. `sel-130` **keeps alignItemWithTrigger active at browser zoom** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "keeps alignItemWithTrigger active at browser zoom".
8. `sel-131` **aligns the selected item with the trigger inline start in ltr** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "aligns the selected item with the trigger inline start in ltr".
9. `sel-132` **aligns the selected item with the trigger inline start in ltr when popup padding shifts the item text** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "aligns the selected item with the trigger inline start in ltr when popup padding shifts the item text".
10. `sel-133` **aligns the selected item with the trigger inline end in rtl** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "aligns the selected item with the trigger inline end in rtl".
11. `sel-134` **aligns the popup with the trigger inline end in rtl when no selected item text is available** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "aligns the popup with the trigger inline end in rtl when no selected item text is available".
12. `sel-135` **keeps item text aligned with the trigger after reopening** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "keeps item text aligned with the trigger after reopening".
13. `sel-555` **paints the popup aligned with the trigger from its first frame when nothing is selected** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "paints the popup aligned with the trigger from its first frame when nothing is selected".
    New upstream since c89b313.
14. `sel-556` **aligns the selected item with the trigger while a transform animation runs on the popup** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "aligns the selected item with the trigger while a transform animation runs on the popup".
    New upstream since c89b313.
15. `sel-557` **keeps the aligned layout when a re-render recreates the item values** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "keeps the aligned layout when a re-render recreates the item values".
    New upstream since c89b313.

### rtl alignment

1. `sel-136` **aligns the selected item with the trigger inline end on first open in the docs-style rtl layout** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-rtl.spec.ts`: "aligns the selected item with the trigger inline end on first open in the docs-style rtl layout".
2. `sel-137` **seeds anchor width from the custom anchor on first open** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-rtl.spec.ts`: "seeds anchor width from the custom anchor on first open". The anchor is the `anchor` input of `BrnSelect`, where Base UI has it on the positioner.

3. `sel-138` **keeps scrolling the aligned list at browser zoom after the popup fills the available height** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "keeps scrolling the aligned list at browser zoom after the popup fills the available height".
4. `sel-139` **treats short popups as top-positioned when maxScrollTop is off by 1px** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "treats short popups as top-positioned when maxScrollTop is off by 1px".
5. `sel-140` **keeps alignItemWithTrigger active when the aligned height is fractionally below minHeight** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "keeps alignItemWithTrigger active when the aligned height is fractionally below minHeight".
6. `sel-141` **does not resize the positioner when the list scrolls before the popup is placed** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "does not resize the positioner when the list scrolls before the popup is placed".

### aligned popup scroll resizing

1. `sel-142` **anchors the popup to the viewport bottom when the selection sits near the list top** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "anchors the popup to the viewport bottom when the selection sits near the list top".
2. `sel-143` **grows a bottom-anchored popup as the list is scrolled and re-pins it to the top** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "grows a bottom-anchored popup as the list is scrolled and re-pins it to the top".
3. `sel-144` **consumes a sub-pixel overscroll into the popup height** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "consumes a sub-pixel overscroll into the popup height".
4. `sel-145` **leaves the popup height alone when the list is already at the anchored edge** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "leaves the popup height alone when the list is already at the anchored edge".
5. `sel-146` **grows a top-anchored popup upward and keeps the list pinned to the bottom** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "grows a top-anchored popup upward and keeps the list pinned to the bottom".
6. `sel-147` **stops growing a top-anchored popup once it fills the available height** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "stops growing a top-anchored popup once it fills the available height".
7. `sel-148` **pins a top-anchored popup that already fills the viewport to the end of the list** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "pins a top-anchored popup that already fills the viewport to the end of the list".
8. `sel-149` **stops resizing once a max-height constrained popup is fully grown** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "stops resizing once a max-height constrained popup is fully grown".
9. `sel-150` **treats a zero max-height as unconstrained rather than collapsing the popup** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "treats a zero max-height as unconstrained rather than collapsing the popup".
10. `sel-151` **centers the transform origin when the positioner has no measurable height** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "centers the transform origin when the positioner has no measurable height".
11. `sel-152` **never applies a non-positive height when the viewport collapses below the margins** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "never applies a non-positive height when the viewport collapses below the margins".
12. `sel-153` **ignores a pinch-zoomed visual viewport outside WebKit** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "ignores a pinch-zoomed visual viewport outside WebKit".
13. `sel-154` **ignores scroll events bubbling to the popup while a Select.List owns scrolling** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "ignores scroll events bubbling to the popup while a Select.List owns scrolling".
14. `sel-155` **grows the popup when it is itself the scroll container** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align-scroll.spec.ts`: "grows the popup when it is itself the scroll container".
15. `sel-156` **closes the aligned popup when the window is resized** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align-close.spec.ts`: "closes the aligned popup when the window is resized". The close reason is `window-resize`.

16. `sel-157` **passes the keyboard close type of an item press to a finalFocus function** (browser; gap)
    Open: tried; the function gets `''`, because the engine's `item-press` event does not carry how the item was pressed (as sel-161, 521). Engine question.

### data-instant

1. `sel-158` **is "dismiss" when Escape closes the popup** (browser; covered)
   rewrite brn-select-instant.spec.ts: "is "dismiss" when Escape closes the popup". Read while the popup animates out (a 10s exit animation, `!important` because the test setup turns animations off). Fails with the popup's data-instant binding removed.
2. `sel-159` **is "click" on the popup and the positioner when a keyboard press on the trigger opens the popup** (browser; covered)
   rewrite brn-select-instant.spec.ts: "is "click" on the popup and the positioner when a keyboard press on the trigger opens the popup". Fails with the popup's data-instant binding removed.
3. `sel-160` **is "click" on the popup and the positioner when an arrow key opens the popup** (browser; covered)
   rewrite brn-select-instant.spec.ts: "is "click" on the popup and the positioner when an arrow key opens the popup". Fails with the popup's data-instant binding removed.
4. `sel-161` **is "click" when a keyboard press on an item closes the popup** (browser; missing feature)
   Open: the popover engine gives `item-press` no instant (`brn-popover-press-instant.ts`), so a keyboard press on an item closes without `click`. Needs an engine change; reported to the owner.
5. `sel-162` **is absent when a mouse press on an item closes the popup** (browser; covered)
   rewrite brn-select-instant.spec.ts: "is absent when a mouse press on an item closes the popup". Read while the popup animates out. Fails with the popup's data-instant forced to "click".
6. `sel-163` **is absent when a drag from the trigger releases on an item** (browser; covered)
   rewrite brn-select-instant.spec.ts: "is absent when a drag from the trigger releases on an item". Fails with the popup's data-instant forced to "click".
7. `sel-164` **is removed when a controlled `open` reopens the popup after a dismissal** (browser; covered)
   rewrite brn-select-instant.spec.ts: "is removed when a controlled `open` reopens the popup after a dismissal". Fails with the popup's data-instant forced to "click".

### data-instant › controlled `open` prop

1. `sel-165` **stays "dismiss" when the parent accepts an Escape close** (browser; covered)
   rewrite brn-select-instant.spec.ts: "stays "dismiss" when the parent accepts an Escape close". Read while the popup animates out. Fails with the popup's data-instant binding removed.
2. `sel-166` **is removed when the prop closes a popup that a keyboard press opened** (browser; covered)
   rewrite brn-select-instant.spec.ts: "is removed when the prop closes a popup that a keyboard press opened". Fails with the popup's data-instant forced to "click".
3. `sel-167` **is removed when the prop reopens the popup during a dismissal** (browser; covered)
   rewrite brn-select-instant.spec.ts: "is removed when the prop reopens the popup during a dismissal". Fails with the popup's data-instant forced to "click".

### tabbing during the exit animation

1. `sel-558` **moves focus out of the closing popup when tabbing backward** (browser; gap)
   Open: tried. In the rewrite, an Escape close returns focus to the trigger when the close starts, so Shift+Tab during the exit animation moves on to the element before the trigger. Base UI keeps focus in the popup until the exit ends, so Shift+Tab lands on the trigger. The popover-next focus return decides this; reported.

## SelectPositioner.test.tsx

### kept-mounted positioner

1. `sel-168` **does not retain stale coordinates while closed** (browser; missing feature)
   Open, engine: tried on 29 December. The rewrite has `keepMounted`, but the positioner of popover-next keeps its coordinates while closed: a port fails with `expected 'translate(50px, 120px)' to be ''`. Base UI `select/positioner/SelectPositioner.test.tsx:52`.

## SelectRoot.test.tsx

### closing before the popup attaches

1. `sel-169` **finishes closing when a layout effect closes it on mount** (react-only: React layout effects closing the popup on mount)
2. `sel-170` **finishes closing when a layout effect closes it right after a press opens it** (react-only: React layout effects closing the popup on mount)

3. `sel-171` **exposes the orientation attribute rendered by Separator** (browser; covered)

### manual unmount lifecycle

1. `sel-172` **automatically unmounts with an actions ref and completes closing once** (browser; covered)
   rewrite brn-select-unmount.spec.ts: "automatically unmounts with an actions ref and completes closing once". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
2. `sel-173` **keeps the popup mounted until the unmount action completes closing** (browser; covered)
   rewrite brn-select-unmount.spec.ts: "keeps the popup mounted until the unmount action completes closing". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
3. `sel-174` **clears the opt-out when a controlled reopen interrupts a pending unmount** (browser; covered)
   rewrite brn-select-unmount.spec.ts: "clears the opt-out when a controlled reopen interrupts a pending unmount". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
4. `sel-175` **ignores an opt-out on a canceled close** (browser; covered)
   rewrite brn-select-unmount.spec.ts: "ignores an opt-out on a canceled close". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
5. `sel-176` **keeps the opt-out when a controlled close is applied in a transition** (browser; missing feature)
   No `actionsRef` and no manual unmount.
6. `sel-177` **closes through the `close` action so `onOpenChange` can opt out** (browser; covered)
   rewrite brn-select-unmount.spec.ts: "closes through the `close` action so `openChangeDetails` can opt out". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
7. `sel-178` **ignores `unmount` while the popup is open** (browser; covered)
   rewrite brn-select-unmount.spec.ts: "ignores `unmount` while the popup is open". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
8. `sel-179` **unmounts when `close` and `unmount` are called in one batch** (browser; covered)
   rewrite brn-select-unmount.spec.ts: "unmounts when `close` and `unmount` are called in one batch". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
9. `sel-180` **still unmounts on a later close after `unmount` was called while open** (browser; covered)
   rewrite brn-select-unmount.spec.ts: "still unmounts on a later close after `unmount` was called while open". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
10. `sel-181` **still unmounts on a later close after `unmount` and a reopen in one batch** (browser; covered)
    rewrite brn-select-unmount.spec.ts: "still unmounts on a later close after `unmount` and a reopen in one batch". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
11. `sel-182` **completes closing once when `unmount` is called twice in one batch** (browser; covered)
    rewrite brn-select-unmount.spec.ts: "completes closing once when `unmount` is called twice in one batch". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.

### server-side rendering

1. `sel-183` **does not link Select.Label before hydration** (react-only: React server rendering and hydration)

### prop: defaultValue

1. `sel-184` **should select the item by default** (browser)
   Ours takes an initial `value`.

### prop: value

1. `sel-185` **should select the item specified by the value prop** (browser)
2. `sel-186` **selects the controlled value when the popup is mounted on the initial render** (browser; covered)
3. `sel-187` **should update the selected item when the value prop changes** (browser)
4. `sel-188` **keeps a new controlled value and focus in $name mode when the previous item is removed in the same update** (browser; covered)
5. `sel-189` **uses the current multiple setting when options and value change together** (browser; not applicable)
   Not applicable: single and multiple are two directives (`hlm-select` and `hlm-select-multiple`), chosen in the template, so `multiple` cannot change at run time.
6. `sel-190` **uses the current comparator when options and value change together** (browser; covered)
7. `sel-191` **should not update the internal value if the controlled value prop does not change** (browser)
   `value` is a `model()`: a selection updates it even when the parent does not take the change.
8. `sel-192` **updates <Select.Value /> label when the value prop changes before the popup opens** (browser)

### prop: itemToStringValue

1. `sel-193` **uses itemToStringValue for form submission** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-form.spec.ts`: "uses itemToStringValue for form submission".
2. `sel-194` **uses itemToStringValue for multiple selection form submission** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "uses itemToStringValue for multiple selection form submission". Fails when the per-value inputs ignore itemToStringValue.
3. `sel-195` **does not invoke itemToStringValue with the value array in multiple mode** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "does not invoke itemToStringValue with the value array in multiple mode". Fails when the shared input serializes the value array.

### prop: itemToStringLabel

1. `sel-196` **uses itemToStringLabel for trigger text when value is object** (browser)
2. `sel-197` **updates trigger text with itemToStringLabel after selecting object item** (browser)

### prop: onValueChange

1. `sel-198` **should call onValueChange when an item is selected** (browser)
   Ours reports it through `valueChange` (the `model()`) and `ControlValueAccessor`.
2. `sel-199` **is not called twice on select** (browser)
   Ours reports it through `valueChange` (the `model()`) and `ControlValueAccessor`.

### prop: defaultOpen

1. `sel-200` **should open the select by default** (browser)
   Ours opens initially with `state="open"` on the popover.
2. `sel-201` **should select an item and close when clicked while opened by default** (browser)
   Ours opens initially with `state="open"` on the popover.

3. `sel-202` **does not dismiss when pressing portalled content inside the popup but outside the list** (browser; gap)
4. `sel-203` **should handle browser autofill** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-autofill.spec.ts`: "should handle browser autofill".
5. `sel-204` **ignores browser autofill in multiple mode** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-autofill.spec.ts`: "ignores browser autofill in multiple mode".
6. `sel-205` **leaves the value untouched when autofill matches no item** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-autofill.spec.ts`: "leaves the value untouched when autofill matches no item".
7. `sel-206` **redirects focus to the trigger when the hidden input is focused** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-form.spec.ts`: "redirects focus to the trigger when the hidden input is focused".
8. `sel-207` **should pass autoComplete to the hidden input** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-form.spec.ts`: "should pass autoComplete to the hidden input".
9. `sel-208` **should handle browser autofill with object values** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-autofill.spec.ts`: "should handle browser autofill with object values".
10. `sel-209` **should handle browser autofill with object values when autofill uses the label** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-autofill.spec.ts`: "should handle browser autofill with object values when autofill uses the label".
11. `sel-210` **matches browser autofill against an item rendered label for primitive values regardless of case** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-autofill.spec.ts`: "matches browser autofill against an item rendered label for primitive values regardless of case".
12. `sel-211` **matches browser autofill by serialized value before an earlier rendered label** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-autofill.spec.ts`: "matches browser autofill by serialized value before an earlier rendered label".
13. `sel-212` **matches browser autofill when an earlier item has no rendered label** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-autofill.spec.ts`: "matches browser autofill when an earlier item has no rendered label".
14. `sel-213` **marks the field dirty and validates after successful autofill** (browser; covered)
    rewrite brn-select-field-autofill.spec.ts: "marks the field dirty and validates after successful autofill". Fails when the form control does not tell the field its value.
15. `sel-214` **does not update field state when autofill is canceled** (browser; covered)
    rewrite brn-select-field-autofill.spec.ts: "does not update field state when autofill is canceled". Fails when a canceled change is applied.
16. `sel-215` **removes [data-dirty] in multiple mode after returning to the initial value** (browser; not applicable)
    Not applicable: Angular forms keep a control dirty once its value changes, even if it returns to its initial value.
17. `sel-216` **compares object values with isItemEqualToValue when clearing [data-dirty] in multiple mode** (browser; not applicable)
    Not applicable: Angular forms keep a control dirty once its value changes, even if it returns to its initial value.
18. `sel-217` **does not invoke isItemEqualToValue with the value array in multiple mode when empty** (browser; not applicable)
    Not applicable: Angular forms keep a control dirty once its value changes, even if it returns to its initial value.
19. `sel-218` **keeps [data-dirty] in multiple mode when the same values return in a different order** (browser; covered)
    rewrite brn-select-root-value.spec.ts: "keeps [data-dirty] in multiple mode when the same values return in a different order". Fails with an order-insensitive value comparison.
20. `sel-219` **ignores hidden-input autofill when $lockState $label** (browser; covered)
    rewrite brn-select-field-autofill.spec.ts: "ignores hidden-input autofill when $lock with a field" and "... without a field". Fails without the locks of the select model and the form control.
21. `sel-220` **does not commit item selection when root is %s and forced open** (browser; covered)
    rewrite brn-select-root-reports.spec.ts: "does not commit item selection when root is %s and forced open". The disabled case clicks with `force`, because Playwright waits for an `aria-disabled` option. Fails without the locks of the item, the commit and the form control.

### prop: modal

1. `sel-221` **should render an internal backdrop when `true`** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-modal.spec.ts`: "should render an internal backdrop when `true`". The backdrop is the popover's `[data-brn-popover-backdrop]`, the element before the positioner.
2. `sel-222` **should not render an internal backdrop when `false`** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-modal.spec.ts`: "should not render an internal backdrop when `false`". The backdrop is the popover's `[data-brn-popover-backdrop]`, the element before the positioner.

### scroll locking › interaction type tracking (openMethod)

1. `sel-223` **keeps touch interaction type when reopening quickly after close** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-lock.spec.ts`: "keeps touch interaction type when reopening quickly after close". The third touch press lands while the popup still carries `data-ending-style`; upstream drives that with a mocked `requestAnimationFrame`, ours with a real 100ms exit animation.
2. `sel-224` **keeps touch positioning during the close transition** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-lock.spec.ts`: "keeps touch positioning during the close transition". Upstream reads the computed `position` of the positioner (`absolute` when anchored, `fixed` when aligned). Ours is `fixed` in both, so the test reads what tells the two apart here: `data-side` stays `bottom`, the transform stays the anchored one and the popup takes no aligned height.
3. `sel-225` **keeps the selected item highlighted when reopening after a touch-driven mouseleave** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-lock.spec.ts`: "keeps the selected item highlighted when reopening after a touch-driven mouseleave".
4. `sel-226` **recomputes positioning before the popup becomes visible again after touch dismiss** (browser; missing feature)
   No touch-specific positioning or scroll lock.

### scroll locking › touch scroll lock

1. `sel-227` **applies scroll lock when a touch-opened popup covers the viewport width** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-lock.spec.ts`: "applies scroll lock when a touch-opened popup covers the viewport width". The width is set on the popup: the popover measures the popup, upstream the positioner.
2. `sel-228` **does not apply scroll lock when a touch-opened popup is narrower than the viewport** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-lock.spec.ts`: "does not apply scroll lock when a touch-opened popup is narrower than the viewport".

### prop: actionsRef

1. `sel-229` **unmounts the select when the `unmount` method is called** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-root-more.spec.ts`: "unmounts the select when the `unmount` method is called". Ours has no `actionsRef`: the method is `api.unmount()` of the exported `brnSelect`, and `preventUnmountOnClose()` comes with `openChangeDetails`.
2. `sel-230` **clears scroll arrow visibility when manually unmounted (strict: %s)** (react-only: Strict Mode)
3. `sel-231` **does not leave a tabbable option while closed and kept mounted after tabbing out** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-root-more.spec.ts`: "does not leave a tabbable option while closed and kept mounted after tabbing out".

### scroll arrows

1. `sel-232` **normalizes overlapping fractional scroll ranges when toggling scroll arrow visibility** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-root-more.spec.ts`: "normalizes overlapping fractional scroll ranges when toggling scroll arrow visibility". The list's scroll metrics are stubbed before the controlled open, where upstream stubs them in a ref callback.
2. `sel-233` **keeps a scroll arrow mounted while its exit animation runs** (browser; missing feature)
   The scroll arrows have no exit animation; `hlm-select-content` removes them with `@if`.

### select inside popover

1. `sel-234` **dismisses the popover with one outside press after reopening an aligned select** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-in-popover.spec.ts`: "dismisses the popover with one outside press after reopening an aligned select".
2. `sel-235` **dismisses the popover after reopening a selected aligned select** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-in-popover.spec.ts`: "dismisses the popover after reopening a selected aligned select".
3. `sel-236` **keeps a modal popover open when choosing a non-modal aligned select item** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-in-popover.spec.ts`: "keeps a modal popover open when choosing a non-modal aligned select item".
4. `sel-237` **does not bubble Escape from a non-modal select to the popover** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-in-popover.spec.ts`: "does not bubble Escape from a non-modal select to the popover".
5. `sel-238` **returns focus to the opener when a select is opened programmatically inside a popover** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-in-popover.spec.ts`: "returns focus to the opener when a select is opened programmatically inside a popover".
6. `sel-239` **does not consume the next outside press after a native drag from a modal select trigger outside all popups** (browser; missing feature)
   No `modal` option: the select never makes the page inert, locks scrolling or adds a backdrop.

### prop: disabled

1. `sel-240` **sets the disabled state** (browser)
2. `sel-241` **updates the disabled state when the disabled prop changes** (browser)
3. `sel-559` **enables the trigger before a parent $name runs** (browser; covered)
   rewrite brn-select-ported-gaps.spec.ts: "enables the trigger before an afterRenderEffect of the parent runs". Upstream runs it with a layout effect and an effect. `afterRenderEffect` is the one Angular runs after rendering.

### prop: readOnly

1. `sel-242` **sets the readOnly state** (browser)
   No `readOnly` input.
2. `sel-243` **opens the popup when clicked** (browser)
   No `readOnly` input.
3. `sel-244` **marks the listbox as readonly when rendered with Select.List** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-root-more.spec.ts`: "marks the listbox as readonly when rendered with Select.List".
4. `sel-245` **opens the popup with $name** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-root-more.spec.ts`: "opens the popup with $name", for ArrowDown, Enter and Space.
5. `sel-246` **does not commit a value when an item is clicked in a popup the user opened** (browser)
   No `readOnly` input.
6. `sel-247` **does not commit a value with Enter on a highlighted item** (browser)
   No `readOnly` input.
7. `sel-248` **does not commit a value with typeahead on a closed trigger** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-closed-typeahead.spec.ts`: "does not commit a value with typeahead on a closed trigger".
8. `sel-249` **moves the highlight with typeahead while the popup is open** (browser)
   No `readOnly` input.

### prop: id

1. `sel-250` **sets the id on the trigger** (browser)
   Ours takes `id` on the trigger.
2. `sel-251` **sets a hidden input id when name is not provided** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-form.spec.ts`: "sets a hidden input id when name is not provided".
3. `sel-252` **does not set a hidden input id when name is provided** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-form.spec.ts`: "does not set a hidden input id when name is provided".

### with Field.Root parent

1. `sel-253` **applies the root id to the trigger** (browser; covered)
   rewrite brn-select-label.spec.ts: "applies the root id to the trigger". The select now registers as the field's label target (`labelTarget: true`), so a field label's `for` names the trigger; fails with `labelTarget: false`.
2. `sel-254` **should receive disabled prop from Field.Root** (browser; covered)
   rewrite brn-select-label.spec.ts: "should receive disabled prop from Field.Root". Fails when the trigger ignores the control's disabled state.
3. `sel-255` **should receive name prop from Field.Root** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "should receive name prop from Field.Root". Fails when the hidden input ignores the control's name.

4. `sel-256` **resets selected index when value is set to null without a null item** (browser; covered)
   rewrite brn-select-root-value.spec.ts: "resets selected index when value is set to null without a null item". The outside buttons are clicked with `element.click()`: the modal select blocks real pointer input outside it. Fails when the model ignores a null value-changed.
5. `sel-257` **does not force-mount the popup on a programmatic value change** (browser; covered)
   rewrite brn-select-root-value.spec.ts: "does not force-mount the popup on a programmatic value change". Fails with items always mounted.

### Form

1. `sel-258` **submits stringified value to onFormSubmit when itemToStringValue is provided** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "submits stringified value to onFormSubmit when itemToStringValue is provided". The select provides form members (`provideBrnSelectMembers`): its hidden input is the validatable, the trigger the focus target, the itemToStringValue string the form value. Failed before the members existed (the raw object was submitted).
2. `sel-259` **submits to an external form when `form` is provided** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-form.spec.ts`: "submits to an external form when `form` is provided".
3. `sel-260` **submits multiple values to an external form when `form` is provided** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "submits multiple values to an external form when `form` is provided". Fails without the per-value inputs' `form` attribute.
4. `sel-261` **triggers native HTML validation on submit** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "triggers native HTML validation on submit". Failed before the members existed (no valueMissing error showed).
5. `sel-262` **clears external errors on change** (browser; not applicable)
   Not applicable: Base UI `Form` errors; in Angular the form control holds its errors.
6. `sel-263` **revalidates immediately after form submission errors** (browser; not applicable)
   Not applicable: Base UI `Form` errors; in Angular the form control holds its errors.

### Field

1. `sel-264` **[data-touched]** (browser; covered)
   rewrite brn-select-field-marks.spec.ts: "[data-touched]". The trigger carries the field state, as Base UI; fails with the trigger's data-touched binding removed.
2. `sel-265` **[data-dirty]** (browser; covered)
   rewrite brn-select-field-marks.spec.ts: "[data-dirty]". Fails with the trigger's data-dirty binding removed.

### Field › [data-filled]

1. `sel-266` **adds [data-filled] attribute when filled** (browser; covered)
   rewrite brn-select-field-marks.spec.ts: "adds [data-filled] attribute when filled". Fails with the trigger's data-filled binding removed.
2. `sel-267` **adds [data-filled] attribute when already filled** (browser; covered)
   rewrite brn-select-field-marks.spec.ts: "adds [data-filled] attribute when already filled". Fails with the trigger's data-filled binding removed.
3. `sel-268` **does not add [data-filled] attribute when single value serializes to empty string** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "does not add [data-filled] attribute when single value serializes to empty string". The select is filled when its value serializes to a non-empty string, or a multiple value is not empty, as Base UI; fails when every non-null value counts as filled.
4. `sel-269` **does not add [data-filled] attribute when a non-string value serializes to empty string** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "does not add [data-filled] attribute when a non-string value serializes to empty string". Fails when every non-null value counts as filled.
5. `sel-270` **does not add [data-filled] attribute when multiple value is empty** (browser; covered)
   rewrite brn-select-field-marks.spec.ts: "does not add [data-filled] attribute when multiple value is empty". Fails with the trigger's data-filled binding removed.
6. `sel-271` **does not add [data-filled] attribute when multiple defaultValue is empty array** (browser; covered)
   rewrite brn-select-field-marks.spec.ts: "does not add [data-filled] attribute when multiple defaultValue is empty array". Fails with the trigger's data-filled binding removed.

### Field

1. `sel-272` **[data-focused]** (browser; covered)
   rewrite brn-select-field-marks.spec.ts: "[data-focused]". Real focus and blur instead of synthetic events; fails with the trigger's data-focused binding removed.

### Field › [data-focused] without a blur event

1. `sel-273` **is removed when the focused trigger becomes disabled** (browser; gap)
   Open: Chromium blurs a disabled button itself, so a browser port cannot show the path without a blur, and the trace needs the browser layer. The model-level test brn-form-control-disabled-focus.spec.ts (form-control-next) carries the tag; it fails when the form control keeps its focus on disable.
2. `sel-274` **is removed when the focused trigger unmounts** (browser; gap)
   Open: Chromium blurs a removed button itself, so a browser port cannot show the path without a blur. The model-level test is brn-field-focus-without-blur.spec.ts in field-next (fails when the field's unregister step keeps the leaving control's focus), but a `sel-` tag there is refused by the field-next inventory, so it carries `fld-30`.

### Field

1. `sel-275` **does not mark as touched when focus moves into the popup** (browser; covered)
   rewrite brn-select-touched.spec.ts: "does not mark as touched when focus moves into the popup". The control and its field stay untouched and the field stays focused while focus is in the popup; the trigger has no `data-touched` / `data-focused` of its own (see old-sel-41).
2. `sel-276` **validates when the popup is blurred** (browser; covered)
   rewrite brn-select-touched.spec.ts: "validates when the popup is blurred". The field is touched and invalid and the trigger has `aria-invalid` once an outside press closes the popup.
   Changed upstream in v1.10.0: a real click opens it and Tab leaves the popup; validation must not run before the blur, and focus must land on the outside element.
3. `sel-277` **prop: validate** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
4. `sel-278` **passes raw value to validate when itemToStringValue is provided** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
5. `sel-279` **prop: validateMode=onSubmit** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
6. `sel-280` **prop: validationMode=onChange** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
7. `sel-281` **revalidates when the controlled value changes externally** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
8. `sel-282` **prop: validationMode=onBlur** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
9. `sel-283` **Field.Label** (browser; covered)
   rewrite brn-select-field.spec.ts: "Field.Label".
10. `sel-284` **Select.Label** (browser; covered)
    rewrite brn-select-label.spec.ts: "Select.Label". New part `brnSelectLabel` (id `<root id>-label`, counted in the model as `label-added` / `label-removed`); the trigger names it only while one is rendered. Fails without the `label-added` or the `label-removed` send.
11. `sel-285` **does not set fallback aria-labelledby when no label is rendered** (browser; covered)
    rewrite brn-select-field.spec.ts: "does not set fallback aria-labelledby when no label is rendered".
12. `sel-286` **updates Select.Label linkage when root id changes** (browser; covered)
    rewrite brn-select-label-links.spec.ts: "updates Select.Label linkage when root id changes". Fails when the root does not rename its triggers.
13. `sel-287` **Select.Label focuses trigger without opening** (browser; covered)
    rewrite brn-select-label.spec.ts: "Select.Label focuses trigger without opening". Fails with the label's focus call removed.
14. `sel-288` **Field.Label links to trigger and focuses it** (browser; covered)
    rewrite brn-select-label-links.spec.ts: "Field.Label links to trigger and focuses it". A click that no press of the trigger began (the browser's click for its label) opens the select. The trigger sits at the top edge, as upstream: an aligned popup would highlight the first item instead (sel-345). Fails when that click is ignored.
15. `sel-289` **Field.Label links to trigger when trigger has an explicit id** (browser; covered)
    rewrite brn-select-label-links.spec.ts: "Field.Label links to trigger when trigger has an explicit id". The trigger registers its own id with the field. Fails without that registration.
16. `sel-290` **Field.Description** (browser; covered)
    rewrite brn-select-field.spec.ts: "Field.Description".

### dynamic items

1. `sel-291` **skips null items when navigating** (browser; covered)
   rewrite brn-select-root-value.spec.ts: "skips null items when navigating". The items are filtered on `(openChange)`. Fails when the model ignores item-removed.
2. `sel-292` **unselects the selected item if removed** (browser; covered)
   rewrite brn-select-dynamic-items.spec.ts: "unselects the selected item if removed". Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). Fails when no element change marks the select for reconciling.
3. `sel-293` **resets the value when the selected item is replaced and the item count is unchanged** (browser; covered)
   rewrite brn-select-dynamic-items.spec.ts: "resets the value when the selected item is replaced and the item count is unchanged". Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). Fails when no element change marks the select for reconciling.
4. `sel-294` **resets the value when every item is replaced and the item count is unchanged** (browser; covered)
   rewrite brn-select-dynamic-items.spec.ts: "resets the value when every item is replaced and the item count is unchanged". Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). Fails when no element change marks the select for reconciling.
5. `sel-295` **keeps the value when the items are only reordered** (browser; gap)
   Open: tried; the port passes, but also with every relist reconciling and the repair dropping the value: a reorder in an Angular `@for` moves the item views without an item-added or item-removed event, so nothing is reconciled and no mutation can make the test fail.
6. `sel-296` **resets to default when the selected item is removed from the list** (browser; covered)
   rewrite brn-select-dynamic-items.spec.ts: "resets to default when the selected item is removed from the list". Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). The first proposed change that changes the value (a pick, an autofill, or this repair) freezes the initial value; the paths before it (the value captured after the first render, a form's written values, also inside a `<form>`) are covered in brn-select-initial-value-forms.spec.ts and brn-select-initial-value-late-form.spec.ts. Fails when no element change marks the select for reconciling.
   Recorded difference: a form write before that change becomes the initial value, and so does any later written value once a form has written, because `ngModel` writes `null` first and its model value only after the first render. Base UI keeps the value it mounted with (`packages/react/src/select/root/SelectRoot.tsx:148`, `initialValueRef`). After the first proposed change the initial value stays, also across a form write or `reset()`. An autofill and this repair are proposed changes too, so they freeze it; in Base UI neither touches the initial value, because the ref is set once at mount and only read (`packages/react/src/select/positioner/SelectPositioner.tsx:208`; autofill, `select/root/SelectRoot.tsx:558`). A `[value]` binding or `setValue()` on the same select counts as such a later written value; Base UI's ref ignores both (`SelectRoot.tsx:148`), tested in brn-select-initial-value-late-form.spec.ts. Test: brn-select-initial-value-forms.spec.ts, "differs from Base UI: a form write before the first pick becomes the initial value (Base UI keeps its mount value, SelectRoot.tsx:148)". Fails when a later written value does not replace a written initial value.
7. `sel-297` **resets via onValueChange and does not break in controlled mode when the selected item is removed** (browser; covered)
   rewrite brn-select-dynamic-items.spec.ts: "resets via onValueChange and does not break in controlled mode when the selected item is removed". Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). Fails when every item is marked selected while the value is set.
8. `sel-298` **resets aligned positioning after controlled value reset and option replacement** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-reset.spec.ts`: "resets aligned positioning after controlled value reset and option replacement". Ours renders 80 options where Base UI renders 40, so that the list is longer than the 896px test viewport and has to scroll.
9. `sel-299` **resets aligned positioning when value reset, option replacement, and controlled open happen together** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-reset.spec.ts`: "resets aligned positioning when value reset, option replacement, and controlled open happen together". Ours renders 80 options where Base UI renders 40, so that the list is longer than the 896px test viewport and has to scroll.
10. `sel-300` **resets aligned positioning when a stale controlled value, option replacement, and controlled open happen together** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align-reset.spec.ts`: "resets aligned positioning when a stale controlled value, option replacement, and controlled open happen together". Ours renders 80 options where Base UI renders 40, so that the list is longer than the 896px test viewport and has to scroll. The popup lets go of the item it opened on once that item takes another value, so the stale value aligns with nothing.
11. `sel-301` **falls back to null when both selected and initial default are removed (uncontrolled)** (browser; covered)
    rewrite brn-select-dynamic-items.spec.ts: "falls back to null when both selected and initial default are removed (uncontrolled)". Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). Fails when no element change marks the select for reconciling.
12. `sel-302` **falls back to null when both selected and initial default are removed (controlled)** (browser; covered)
    rewrite brn-select-dynamic-items.spec.ts: "falls back to null when both selected and initial default are removed (controlled)". Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). Fails when every item is marked selected while the value is set.
13. `sel-560` **keeps the value when item values are recreated without isItemEqualToValue** (browser; covered)
    rewrite brn-select-dynamic-items.spec.ts: "keeps the value when item values are recreated without isItemEqualToValue". New upstream since c89b313. Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). A value-only change of an item (`item-changed`) does not reconcile, as Base UI's positioner checks only element changes. Fails when an item change also reconciles.

### typeahead

1. `sel-303` **matches an item by its label when the rendered text differs** (browser)
2. `sel-304` **starts a new search after focus leaves the select** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-closed-typeahead.spec.ts`: "starts a new search after focus leaves the select".
3. `sel-305` **does not trigger selection when Space is pressed during text navigation** (browser; covered)
   helm keyboard: "extends type-ahead with Space so "In P" highlights In Prüfung". helm keyboard: "does not toggle when Space extends type-ahead in a multiple select".
4. `sel-306` **skips disabled items and commits the next match via typeahead on a closed trigger** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-closed-typeahead.spec.ts`: "skips disabled items and commits the next match via typeahead on a closed trigger".
5. `sel-307` **commits typeahead on a closed trigger when items are provided** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-closed-typeahead.spec.ts`: "commits typeahead on a closed trigger when items are provided".
6. `sel-308` **commits nothing when the only typeahead match is disabled (closed trigger)** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-closed-typeahead.spec.ts`: "commits nothing when the only typeahead match is disabled (closed trigger)".
7. `sel-309` **does not let a disabled double-letter item block rapid cycling among enabled matches** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-closed-typeahead.spec.ts`: "does not let a disabled double-letter item block rapid cycling among enabled matches".
8. `sel-310` **skips disabled items when highlighting via typeahead on an open popup** (browser)
9. `sel-311` **starts from the first match after value reset (closed)** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-closed-typeahead.spec.ts`: "starts from the first match after value reset (closed)".
10. `sel-312` **does not jump matches after a closed-state value reset** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-closed-typeahead.spec.ts`: "does not jump matches after a closed-state value reset".

### prop: multiple

1. `sel-313` **removes selections that no longer exist** (browser; gap)
   Open: tried; the port passes without any reconciling: the items unmount when the popup closes, so removals while closed are not seen, and the reopened popup marks nothing for a value without items. Base UI keeps the items mounted after the first open (`positioner/SelectPositioner.tsx:118`, `keepMounted: true`) and drops removed values when the mounted list changes (`:199-222`), so its value really changes; ours keeps `[a, c]`. On the owner list as a difference to decide.
2. `sel-314` **removes selections replaced without changing the item count** (browser; covered)
   rewrite brn-select-dynamic-items.spec.ts: "removes selections replaced without changing the item count". Removed or added items are reconciled once per render (`reconcile` pending, command `reconcile-items`, event `items-settled`). Fails when no element change marks the select for reconciling.
3. `sel-315` **should allow multiple selections when multiple is true** (browser; covered)
   e2e manual: "should stay open after selecting an option in multi mode".
4. `sel-316` **keeps the selection when items are added and none of the selected ones are removed** (browser; covered)
   rewrite brn-select-multiple-anchor.spec.ts: "keeps the selection when items are added and none of the selected ones are removed". Fails when adding an item rewrites the selection.
5. `sel-317` **should deselect items when clicked again in multiple mode** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "should deselect items when clicked again in multiple mode".
6. `sel-318` **should update selected items when the controlled value prop changes while open** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "should update selected items when the controlled value prop changes while open".
7. `sel-319` **keeps the active index on a deselected item in multiple mode** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "keeps the active index on a deselected item in multiple mode".
8. `sel-320` **highlights the first selected item in rendered order regardless of value order** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "highlights the first selected item in rendered order regardless of value order".
9. `sel-321` **re-elects the anchor when the anchor item value changes in place** (browser; covered)
   rewrite brn-select-multiple-anchor.spec.ts: "re-elects the anchor when the anchor item value changes in place". Fails when the model ignores item-changed.
10. `sel-322` **moves the anchor to the next selected item when the anchor item leaves the list** (browser; covered)
    rewrite brn-select-multiple-anchor.spec.ts: "moves the anchor to the next selected item when the anchor item leaves the list". Fails when the anchor is the last selected item instead of the first.
11. `sel-323` **re-anchors backwards when a new isItemEqualToValue identity re-runs every item** (browser; covered)
    rewrite brn-select-multiple-anchor.spec.ts: "re-anchors backwards when a new isItemEqualToValue identity re-runs every item". The comparer is replaced with a new function together with the value. Fails when the anchor is the last selected item instead of the first.
12. `sel-324` **aligns the first selected item with the trigger when alignItemWithTrigger is active** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "aligns the first selected item with the trigger when alignItemWithTrigger is active".
13. `sel-325` **anchors to the first selected item when opened with the keyboard** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "anchors to the first selected item when opened with the keyboard".
14. `sel-326` **continues arrow navigation from the anchor rather than the top of the list** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "continues arrow navigation from the anchor rather than the top of the list".
15. `sel-327` **keeps the highlight on an item deselected with the keyboard** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "keeps the highlight on an item deselected with the keyboard".
16. `sel-328` **anchors to the first selected item in rendered order across groups** (browser; covered)
    rewrite brn-select-multiple-anchor.spec.ts: "anchors to the first selected item in rendered order across groups". Fails when the anchor is the last selected item instead of the first.
17. `sel-329` **scrolls the first selected item into view on open** (browser; covered)
    rewrite brn-select-root-gaps.spec.ts: "scrolls the first selected item into view on open". As upstream, the popup scrolls (alignItemWithTrigger off) and the first selected item is highlighted and inside it. Fails with the runner's scroll-into-view and focus scrolling turned off.
18. `sel-330` **should handle defaultValue as array in multiple mode** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "should handle defaultValue as array in multiple mode".
19. `sel-331` **should serialize multiple values correctly for form submission** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "should serialize multiple values correctly for form submission".
20. `sel-332` **does not submit multiple values when disabled** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "does not submit multiple values when disabled".
21. `sel-333` **should serialize empty array as empty string in multiple mode** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "should serialize empty array as empty string in multiple mode".
22. `sel-334` **does not mark the hidden input as required when selection exists** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "does not mark the hidden input as required when selection exists".
23. `sel-335` **keeps the hidden input required when no selection exists** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "keeps the hidden input required when no selection exists".
24. `sel-336` **should not close popup when selecting items in multiple mode** (browser; covered)
    e2e manual: "should stay open after selecting an option in multi mode (2)".
25. `sel-337` **should close popup in single select mode** (browser; covered)
    e2e manual: "should close after selecting an option in single mode".
26. `sel-338` **should update selected items when value prop changes** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-multiple.spec.ts`: "should update selected items when value prop changes".
27. `sel-561` **keeps the highlight on an item deselected with the keyboard when item values are recreated** (browser; covered)
    rewrite brn-select-multiple-anchor.spec.ts: "keeps the highlight on an item deselected with the keyboard when item values are recreated". Fails when multiple selection ignores isItemEqualToValue.

### prop: isItemEqualToValue

1. `sel-339` **matches object values using the provided comparator** (browser)
2. `sel-340` **matches object values when the popup is mounted on the initial render** (browser; covered)
   rewrite brn-select-root-gaps.spec.ts: "matches object values when the popup is mounted on the initial render". Fails when single selection compares with `===` in place of isItemEqualToValue.
3. `sel-341` **passes item as the first comparator argument in multiple mode** (browser; covered)
   rewrite brn-select-root-gaps.spec.ts: "passes item as the first comparator argument in multiple mode". Fails with the comparator's arguments swapped in multiple mode.

### prop: onItemHighlighted

1. `sel-342` **reports the highlighted value and index with the reason for each change** (browser; covered)
   rewrite brn-select-root-reports.spec.ts: "reports the highlighted value and index with the reason for each change". The item an opening highlights is reported with the reason `none`. Fails when it keeps `keyboard`.
2. `sel-343` **reports a typeahead match as a keyboard highlight** (browser)
   No `onItemHighlighted` output.

### prop: highlightItemOnHover

1. `sel-344` **highlights an item on mouse move by default** (browser)
2. `sel-345` **highlights the first item after opening when alignItemWithTrigger is active and no value is selected** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align.spec.ts`: "highlights the first item after opening when alignItemWithTrigger is active and no value is selected".
3. `sel-346` **does not highlight items from mouse movement when disabled** (browser)
   No `highlightItemOnHover` option: hovering an item always highlights it.
4. `sel-347` **does not remove highlight when mousing out of popup when disabled** (browser)
   No `highlightItemOnHover` option: hovering an item always highlights it.

### groups

1. `sel-348` **navigates across groups without stopping on labels or separators** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-group.spec.ts`: "navigates across groups without stopping on labels or separators".

### item-aligned popup interaction

1. `sel-349` **does not move the popup or its list when hovering items at its edges** (browser; covered)
   rewrite brn-select-align-edges.spec.ts: "does not move the popup or its list when hovering items at its edges". Fails when a hovered item is scrolled into view.
2. `sel-350` **keeps the highlighted item visible while keyboard navigation grows the popup** (browser; covered)
   rewrite brn-select-align-edges.spec.ts: "keeps the highlighted item visible while keyboard navigation grows the popup". Fails when the aligned popup never grows.

### opening

1. `sel-351` **does not carry an ArrowUp opening over to a later pointer opening** (browser)

### closing

1. `sel-352` **reports a close after the parent declined an open without canceling it** (browser; covered)
   rewrite brn-select-declined-open.spec.ts: "reports no close after the parent declined an open without canceling it, where Base UI reports one". Recorded difference: Base UI's store counts the last request as the state of a controlled popup until the `open` prop changes, so it reports the close (`packages/react/src/utils/popups/store.ts:393-396`); its test says the store cannot tell a declined open from a late one (`packages/react/src/select/root/SelectRoot.test.tsx:7948`). Our engine leaves the popup closed, so there is nothing to close. The same rule as menu-112. Fails when the engine reports a close from closed.
2. `sel-353` **does not report a close after the parent canceled an open** (browser; covered)
   rewrite brn-select-canceled-open.spec.ts: "does not report a close after the parent canceled an open of a $kind select". It runs on a controlled select, as upstream, and on an uncontrolled one, where the cancel decides whether it opens. The report itself cannot fail on its own, because the engine reports no close from closed (sel-352). Fails when the open is not canceled.
3. `sel-354` **does not notify the interactions of a close that onOpenChange cancels** (browser; covered)
   rewrite brn-select-ported-gaps.spec.ts: "does not notify openChange of a close that openChangeDetails cancels". Upstream listens on an internal store. Here it is the output `openChange`, the only one that hears of a close.
4. `sel-355` **keeps the highlight on the item while the popup animates out** (browser; covered)
   rewrite brn-select-root-reports.spec.ts: "keeps the highlight on the item while the popup animates out". The closing state keeps its highlight and reports it cleared once the popup is hidden. Fails when closing has no highlighted item.

### trigger render cost

1. `sel-356` **does not re-render the trigger while navigating the list** (react-only: React re-render counts)

### selected index

1. `sel-562` **highlights the selected item when it mounts after the value changed while open** (browser; covered)
   rewrite brn-select-selected-index.spec.ts: "highlights the selected item when it mounts after the value changed while open". As Base UI's positioner (an item that newly holds the value takes the selected index; items already there keep it), an added or changed item that holds the value moves the held anchor, and the highlight follows while it is anchored. Fails without that rule in `heldAfter` (brn-select-list.ts): the highlight stays on `a`.
2. `sel-563` **highlights an open item whose value changes to the selected value** (browser; covered)
   rewrite brn-select-selected-index.spec.ts: "highlights an open item whose value changes to the selected value". Fails when the model ignores item-changed.
3. `sel-564` **opens on the selected item after the controlled value changed while closed** (browser; covered)
   rewrite brn-select-selected-index.spec.ts: "opens on the selected item after the controlled value changed while closed". Fails when a closed select ignores value-changed.
4. `sel-565` **opens on the selected item when item values are new objects on every render** (browser; covered)
   rewrite brn-select-selected-index.spec.ts: "opens on the selected item when item values are new objects on every render". Fails when single selection ignores isItemEqualToValue.
5. `sel-566` **opens on the $name value that onOpenChange sets as the popup opens** (browser; covered)
   rewrite brn-select-open-change-value.spec.ts: "opens on the $name value that onOpenChange sets as the popup opens [sel-566]". The popup opens on the value set in `(openChange)` (open `phase: 'entering'` until the first render after opening), and Enter on that item emits it although the select already holds it. The string case fails with select-next's form control set to `equalProposal: 'refused'`. The object case emits either way, because the picked object is a new object the form control does not count as equal.
6. `sel-567` **opens on the value that onOpenChange sets when reopened during the exit animation** (browser; covered)
   rewrite brn-select-open-change-value.spec.ts: "opens on the value that onOpenChange sets when reopened during the exit animation [sel-567]". New upstream since c89b313. Fails with select-next's form control set to `equalProposal: 'refused'` (no valueChange for 'bob').

## SelectScrollArrow.test.tsx

1. `sel-357` **$name** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "$name".
2. `sel-358` **does not start auto-scrolling for a mouse move that did not move the pointer** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "does not start auto-scrolling for a mouse move that did not move the pointer".
3. `sel-359` **does not let continuous pointer movement postpone the scheduled scroll** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "does not let continuous pointer movement postpone the scheduled scroll".
4. `sel-360` **stops auto-scrolling once the pointer leaves the arrow** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "stops auto-scrolling once the pointer leaves the arrow".
5. `sel-361` **snaps a sub-pixel offset to the exact top edge and then stops scrolling** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "snaps a sub-pixel offset to the exact top edge and then stops scrolling".
6. `sel-362` **scrolls the popup itself when no Select.List is rendered** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "scrolls the popup itself when no Select.List is rendered".
7. `sel-363` **reflects scrollability on the %s arrow when the popup has no registered items** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "reflects scrollability on the %s arrow when the popup has no registered items".
8. `sel-364` **hides the arrow when an item-less popup is already scrolled to its edge** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "hides the arrow when an item-less popup is already scrolled to its edge".
9. `sel-365` **ignores pointer interaction when the arrow has no scrollable popup** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-scroll-arrow.spec.ts`: "ignores pointer interaction when the arrow has no scrollable popup".

## store.test.tsx

1. `sel-366` **publishes synchronized values in a single store transaction** (react-only: the internal React store and its transactions)
2. `sel-367` **provides setOpen to a descendant ref callback on the first commit** (react-only: the internal React store and its transactions)
3. `sel-368` **synchronizes an updated disabled prop after descendant ref callbacks** (react-only: the internal React store and its transactions)

## SelectTrigger.test.tsx

1. `sel-369` **throws a descriptive error when rendered outside <Select.Root>** (browser; covered)
   rewrite brn-select-outside-root.spec.ts: "throws a descriptive error when rendered outside <Select.Root>". Checked for the trigger and six more parts. Our text names the part and the fix. Fails when the missing root is not checked.
   Changed upstream in v1.10.0: the expected error message lost its `Base UI: ` prefix. The behaviour is the same.
2. `sel-370` **closes an aligned popup when focus lands on the trigger so it is not obscured** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-close.spec.ts`: "closes an aligned popup when focus lands on the trigger so it is not obscured". The close reason is `none`. The focus the opening press gives the trigger arrives while the popup is still entering and does not close it; Base UI gets the same from its not yet rendered `open`.
3. `sel-371` **keeps a non-aligned popup open when focus lands on the trigger** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-align-close.spec.ts`: "keeps a non-aligned popup open when focus lands on the trigger".

### releasing the opening press

1. `sel-372` **ignores a later release when the opening press was released immediately** (browser; missing feature)
   Open with sel-374: nothing closes on a release yet, so a port of this test could not fail.
2. `sel-373` **keeps the popup open when the press slips up to 5px off the trigger** (browser; missing feature)
   Open with sel-374: nothing closes on a release yet, so a port of this test could not fail.
3. `sel-374` **closes the popup when the press is dragged off the trigger and released** (browser; missing feature)
   Open, select: the engine is ready, a mouse press opens with `release: 'pending'` (`libs/brain/select-next/src/lib/brn-select-trigger.ts:149`) and `press-released-outside` would close. The trigger needs a document `mouseup` listener that sends it, with Base UI's 5px reach.
4. `sel-375` **keeps the popup open when the press is released inside a popup in a shadow root** (browser; missing feature)
   Open with sel-374: nothing closes on a release yet, so a port of this test could not fail.
5. `sel-568` **ignores a held press released after the popup closed and reopened** (browser; gap)
   Open with sel-374: nothing closes on a release yet, so a port of this test could not fail.
6. `sel-569` **removes its document mouseup listener when unmounted during the opening press** (browser; gap)
   Open with sel-374: nothing closes on a release yet, so a port of this test could not fail.

### disabled state

1. `sel-376` **is removed from the tab order when disabled and not rendered as a button** (browser; not applicable)
   Not applicable: the trigger is always a native `button` (`button[brnSelectTrigger]`).
2. `sel-377` **cannot be focused when disabled** (browser)
3. `sel-378` **does not toggle the popup when disabled** (browser; covered)
   e2e manual: "should not open if disabled".

### placeholder state

1. `sel-379` **should have the data-placeholder attribute when provided `null` value** (browser)
2. `sel-380` **should have the data-placeholder attribute when provided custom property with `itemToStringValue`** (browser)
   Ours uses `isSingleValuePresent` for a custom empty value.
3. `sel-381` **should have the data-placeholder attribute when provided { value: null }** (browser)
4. `sel-382` **should not have the data-placeholder attribute when provided a value** (browser)
5. `sel-383` **should not have the data-placeholder attribute when multiple mode has a default value** (browser; covered)
   rewrite brn-select-value-multiple.spec.ts: "should not have the data-placeholder attribute when multiple mode has a default value". Fails with the value's data-placeholder forced on.

### style hooks

1. `sel-384` **sets data-popup-side to the current popup side** (browser; covered)
   rewrite brn-select-popup-side.spec.ts: "sets data-popup-side to the current popup side". The trigger reads the popover placement's side while the popup is open or animating out, as Base UI's trigger reads `popupSide` while mounted. Failed before the trigger had the attribute.
2. `sel-385` **sets data-popup-side to the resolved side when alignItemWithTrigger is active** (browser; covered)
   rewrite brn-select-popup-side.spec.ts: "sets data-popup-side to the resolved side when alignItemWithTrigger is active". The positioner reports `data-side="none"` while the trigger reports the placement's resolved side. Failed before the trigger had the attribute.
3. `sel-386` **should have the data-popup-open and data-pressed attributes when open** (browser)
   No `data-popup-open` or `data-pressed` attribute on the trigger; it sets `aria-expanded`.

### prop: required

1. `sel-387` **sets aria-required attribute when required** (browser)
   No `required` input: the trigger never gets `aria-required`.

## SelectValue.test.tsx

### prop: children

1. `sel-388` **accepts a function with a value parameter** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "accepts a function with a value parameter". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.
2. `sel-389` **overrides the text when children is a string** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "overrides the text when children is a string". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.

### prop: items (object format)

1. `sel-390` **displays the label from items object when no children are provided** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
2. `sel-391` **updates the label when value changes with items object** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
3. `sel-392` **falls back to raw value when value is not in items object** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
4. `sel-393` **supports ReactNode labels in items object** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "supports ReactNode labels in items object". Recorded difference: Base UI takes a ReactNode as a label in `items` (`packages/react/src/select/value/SelectValue.test.tsx:143`); ours are strings, so markup is content of `brn-select-value`. Fails without the projected content.
5. `sel-394` **can lookup null value** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.

### prop: items (array format)

1. `sel-395` **displays the label from items array when no children are provided** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
2. `sel-396` **updates the label when value changes with items array** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
3. `sel-397` **falls back to raw value when value is not in items array** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
4. `sel-398` **supports ReactNode labels in items array** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "supports ReactNode labels in items array". Recorded difference: Base UI takes a ReactNode as a label in `items` (`packages/react/src/select/value/SelectValue.test.tsx:260`); ours are strings, so markup is content of `brn-select-value`. Fails without the projected content.
5. `sel-399` **is not stale after being updated** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.

### prop: itemToStringLabel

1. `sel-400` **uses custom itemToStringLabel function** (browser)
2. `sel-401` **falls back to label/value properties when functions are not provided** (browser; covered)
   rewrite brn-select-form-submit.spec.ts: "falls back to label/value properties when functions are not provided". Fails without the `{ label, value }` fallback of the serialization.

### prop: children (takes precedence over items)

1. `sel-402` **uses children string over items object** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "uses children string over items object". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.
2. `sel-403` **uses children function over items array** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "uses children function over items array". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.

3. `sel-404` **changes text when the value changes** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "changes text when the value changes". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.

### prop: multiple

1. `sel-405` **displays comma-separated labels for multiple values with items object** (browser; covered)
   rewrite brn-select-value-multiple.spec.ts: "displays comma-separated labels for multiple values with items object". The labels come from the root's `items`. Fails with the labels joined by ' | '.
2. `sel-406` **displays comma-separated labels for multiple values with items array** (browser; covered)
   rewrite brn-select-value-multiple.spec.ts: "displays comma-separated labels for multiple values with items array". The labels come from the root's `items`. Fails with the labels joined by ' | '.
3. `sel-407` **supports ReactNode labels for multiple selections** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "supports ReactNode labels for multiple selections". Recorded difference: Base UI takes a ReactNode as a label in `items` (`packages/react/src/select/value/SelectValue.test.tsx:508`); ours are strings, so markup is content of `brn-select-value`. Fails without the projected content.
4. `sel-408` **falls back to raw values when no items are provided** (browser; covered)
   rewrite brn-select-value-multiple.spec.ts: "falls back to raw values when no items are provided". Fails with the labels joined by ' | '.
5. `sel-409` **displays single value when only one value is selected in multiple mode** (browser; covered)
   rewrite brn-select-value-multiple.spec.ts: "displays single value when only one value is selected in multiple mode". Fails with the first selected value dropped from the labels.
6. `sel-410` **displays empty when no values are selected in multiple mode** (browser; covered)
   rewrite brn-select-value-multiple.spec.ts: "displays empty when no values are selected in multiple mode". Fails when no selected value shows 'none'.
7. `sel-411` **children function receives array of values in multiple mode** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "children function receives array of values in multiple mode". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.
8. `sel-412` **children prop takes precedence over items in multiple mode** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "children prop takes precedence over items in multiple mode". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.
9. `sel-413` **defaults to empty array when no value is provided** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "defaults to empty array when no value is provided". Fails when the value of a multiple select is not turned into a list.

### prop: placeholder

1. `sel-414` **displays placeholder when no value is selected** (browser; covered)
   helm placeholder: "shows the placeholder when the signal form value is an empty string". An empty string is no value (`isSingleValuePresent`).
2. `sel-415` **displays placeholder when value is null** (browser)
3. `sel-416` **does not display placeholder when value is selected** (browser; covered)
   helm placeholder: "hides the placeholder once a value is selected".
4. `sel-417` **children prop takes precedence over placeholder** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "children prop takes precedence over placeholder". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.
5. `sel-418` **children function takes precedence over placeholder** (browser; covered)
   rewrite brn-select-value-content.spec.ts: "children function takes precedence over placeholder". Content of `brn-select-value` replaces the label and the placeholder, and reads the value through `#selected="brnSelectValue"`. Fails without the projected content.
6. `sel-419` **null item label in items takes precedence over placeholder** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
7. `sel-420` **uses placeholder when items have null value without label** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
8. `sel-421` **displays placeholder when object items do not have a null key** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
9. `sel-422` **null key label in object items takes precedence over placeholder** (browser)
   No `items` input on the root: labels come from `itemToString` or a value template.
10. `sel-423` **supports ReactNode as placeholder** (browser; covered)
    rewrite brn-select-value-content.spec.ts: "supports ReactNode as placeholder". Recorded difference: Base UI takes a ReactNode placeholder (`packages/react/src/select/value/SelectValue.test.tsx:752`); ours are strings, so markup is content of `brn-select-value`. Fails without the projected content.

## Shared suite: popupConformanceTests

Called from SelectRoot.test.tsx with a click trigger, the role `listbox` and `alwaysMounted: 'only-after-open'`.

### IME dismissal

1. `sel-424` **dismisses after a composition is dropped without compositionend** (browser; covered)
   rewrite brn-select-dismiss-press.spec.ts: "dismisses after a composition is dropped without compositionend". Fails when an open composition stops Escape.
   Moved upstream in v1.10.0 (#6488) from popupConformanceTests › IME dismissal to popupDismissConformanceTests › IME composition, which SelectRoot.test.tsx calls.
2. `sel-425` **preserves the popup for an IME Escape identified by $name** (browser; covered)
   rewrite brn-select-dismiss-press.spec.ts: "preserves the popup for an IME Escape identified by $name". Fails when Escape is not checked for a composition.
   Moved upstream in v1.10.0 (#6488) from popupConformanceTests › IME dismissal to popupDismissConformanceTests › IME composition, which SelectRoot.test.tsx calls.

### controlled mode

1. `sel-426` **opens the popup with the `open` prop** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "opens the popup with the `open` prop".
2. `sel-427` **reports every close request while `open={true}` keeps the popup open** (browser; covered)
   rewrite brn-select-open-change.spec.ts: "reports every close request while `open={true}` keeps the popup open". Through `openChangeDetails`. Proof (temporary engine mutations, reverted): fails with every reason reported as `none`, and with the popover treated as uncontrolled.

### prop: defaultOpen

1. `sel-428` **opens initially and remains uncontrolled** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "opens initially and remains uncontrolled".
2. `sel-429` **is ignored when `open={false}` is passed** (browser; covered)
   rewrite brn-select-open-change.spec.ts: "is ignored when `open={false}` is passed". Fails when only `open={true}` makes the popover controlled.
3. `sel-430` **is ignored when `open={true}` is passed, so Escape cannot close** (browser; covered)
   rewrite brn-select-open-change.spec.ts: "is ignored when `open={true}` is passed, so Escape cannot close". Fails with the popover treated as uncontrolled.

### prop: onOpenChange

1. `sel-431` **is called with the new open state and the change details** (browser; covered)
   rewrite brn-select-open-change.spec.ts: "is called with the new open state and the change details". Fails with every reason reported as `none`.
2. `sel-432` **keeps the popup closed when the open change is canceled** (browser; covered)
   rewrite brn-select-open-change.spec.ts: "keeps the popup closed when the open change is canceled". Fails with `cancel()` made a no-op, and with every reason reported as `none`.
3. `sel-433` **is not called when the `close` action is called while closed** (browser; covered)
   rewrite brn-select-open-change.spec.ts: "is not called when the `close` action is called while closed". The `close` action is `api.close()`. Fails when `api.close()` always reports a close.
4. `sel-434` **is not called when the `close` action is called after the `open` prop opened and closed the popup** (browser; covered)
   rewrite brn-select-open-change.spec.ts: "is not called when the `close` action is called after the `open` prop opened and closed the popup". Fails when `api.close()` always reports a close.
5. `sel-435` **is called when the `close` action is called while open** (browser; covered)
   rewrite brn-select-open-change.spec.ts: "is called when the `close` action is called while open". Fails with every reason reported as `none`.
6. `sel-436` **cancels a pending hover open when the `close` action is called** (browser; not applicable)
   Not applicable: the suite runs this only for a hover trigger; the select opens on a click.
7. `sel-437` **cancels a pending hover open when the `close` action is called while the popup is still mounted** (browser; not applicable)
   Not applicable: the suite runs this only for a hover trigger; the select opens on a click.
8. `sel-438` **reopens a popup that is still mounted once the hover delay ends without a `close` action** (browser; not applicable)
   Not applicable: the suite runs this only for a hover trigger; the select opens on a click.
9. `sel-439` **is not called when the pointer leaves the trigger before the hover delay ends** (browser; not applicable)
   Not applicable: the suite runs this only for a hover trigger; the select opens on a click.
10. `sel-440` **opens once the hover delay ends without a `close` action** (browser; not applicable)
    Not applicable: the suite runs this only for a hover trigger; the select opens on a click.
11. `sel-441` **closes normally after a canceled close that asked to keep the popup mounted** (browser; covered)
    rewrite brn-select-open-change.spec.ts: "closes normally after a canceled close that asked to keep the popup mounted". Fails with `cancel()` made a no-op.
12. `sel-442` **keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name** (browser; covered)
    rewrite brn-select-open-complete.spec.ts: "keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name".

### trigger DOM node

1. `sel-443` **keeps the same node from the first commit through open and close** (react-only: React keeping the same DOM node between renders)
2. `sel-444` **keeps the same node when the `id` prop changes** (react-only: React keeping the same DOM node between renders)

### ARIA attributes

1. `sel-445` **has the listbox role on the popup** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "has the listbox role on the popup".
2. `sel-446` **has the `aria-controls` attribute on the trigger** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "has the `aria-controls` attribute on the trigger".
3. `sel-447` **opens on trigger click and sets `aria-expanded` on the trigger** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "opens on trigger click and sets `aria-expanded` on the trigger".
4. `sel-448` **has the `aria-haspopup` attribute on the trigger** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "has the `aria-haspopup` attribute on the trigger".
5. `sel-449` **allows a custom `id` prop** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "allows a custom `id` prop".

### prop: onOpenChangeComplete without animations

1. `sel-450` **is called on open in the commit that mounts the popup** (browser; missing feature)
   `stateChanged` reports the new state only: no reason, no event, and the change cannot be canceled or kept from finishing.

### prop: onOpenChangeComplete

1. `sel-451` **is not called on mount when closed** (browser; covered)
   rewrite brn-select-open-complete.spec.ts: "is not called on mount when closed".
2. `sel-452` **is called on open when there is no enter animation** (browser; covered)
   rewrite brn-select-open-complete.spec.ts: "is called on open when there is no enter animation".
3. `sel-453` **is called on close when there is no exit animation** (browser; covered)
   rewrite brn-select-open-complete.spec.ts: "is called on close when there is no exit animation". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.
4. `sel-454` **is not called on close when onOpenChange prevents unmounting after an await** (browser; covered)
   rewrite brn-select-open-complete.spec.ts: "is not called on close when openChangeDetails prevents unmounting after an await".
5. `sel-455` **is called on open once the enter animation finishes** (browser; covered)
   rewrite brn-select-open-complete.spec.ts: "is called on open once the enter animation finishes".
6. `sel-456` **is called on close once the exit animation finishes** (browser; covered)
   rewrite brn-select-open-complete.spec.ts: "is called on close once the exit animation finishes". Runs with `itemsMounted="on-open"`, so a closed popup leaves the page as in Base UI.

### animations

1. `sel-457` **removes the popup when there is no exit animation defined** (browser; covered)
   rewrite brn-select-touch-tap.spec.ts: "removes the popup when there is no exit animation defined". Fails with the positioner always shown (`display: grid`).
2. `sel-458` **hides the kept-mounted popup once the exit animation finishes** (browser; covered)
   rewrite brn-select-open-complete.spec.ts: "hides the kept-mounted popup once the exit animation finishes".

### touch

1. `sel-570` **opens on a tap on the trigger** (browser; covered)
   rewrite brn-select-touch-tap.spec.ts: "opens on a tap on the trigger". New upstream since c89b313. Fails when the trigger ignores a press whose last input was touch.
2. `sel-571` **closes on another tap on the trigger** (browser; covered)
   rewrite brn-select-touch-tap.spec.ts: "closes on another tap on the trigger". New upstream since c89b313. Fails when the trigger ignores a press whose last input was touch (the tap cannot open the popup it then closes).
3. `sel-572` **covers the page with a backdrop when a tap opens it** (browser; covered)
   rewrite brn-select-touch-tap.spec.ts: "covers the page with a backdrop when a tap opens it". New upstream since c89b313. Narrowed (owner decision): the check looks only at the internal backdrop (`[role="presentation"][data-brn-popover-backdrop]`, computed `position: fixed`), because upstream's any-`[role="presentation"]` check also matches the popover positioner here. Fails with the select made non-modal (`BRN_POPOVER_MODAL` false).

## Shared suite: popupListConformanceTests

Called from SelectRoot.test.tsx with DOM focus, `selectable`, Home and End, typeahead, Enter and Space opening, a modal popup, a trigger click that closes, and `listEnd: 'stop'`.

### pointer

1. `sel-459` **highlights and focuses the hovered item** (browser)
   Ours makes the hovered option active; focus stays on the trigger.
2. `sel-460` **clears the highlight when the pointer leaves the list without leaving focus on an item** (browser)
   Ours keeps the active option when the pointer leaves it.
3. `sel-461` **continues keyboard navigation from the hovered item** (browser)
4. `sel-462` **activates the hovered item with Enter** (browser)
5. `sel-463` **lets the pointer take the highlight back after keyboard navigation** (browser; covered)
   rewrite brn-select-list-conformance-keys.spec.ts: "lets the pointer take the highlight back after keyboard navigation". Fails when a hovered item does not take the highlight.
6. `sel-464` **keeps the highlight when a touch scroll starts on the highlighted item** (browser)
7. `sel-465` **keeps the highlight when the pointer moves straight onto content inside another item** (browser)
8. `sel-466` **clears the highlight when the pointer leaves an item to outside the document** (browser)
   Ours keeps the active option when the pointer leaves it.
9. `sel-467` **does not activate a disabled item** (browser; covered)
   e2e: "should not be able to select a disabled option".
10. `sel-468` **ignores right clicks on the trigger and on items** (browser; covered)
    rewrite brn-select-list-conformance-keys.spec.ts: "ignores right clicks on the trigger and on items". Fails when the trigger opens on any mouse button (its `button !== 0` check removed); a right click never clicks an item in the browser.
11. `sel-469` **keeps the keyboard highlight while the list scrolls under a resting pointer** (browser)
12. `sel-470` **does not scroll the list when hovering a partially visible item at either edge** (browser; covered)
    rewrite brn-select-list-conformance-scroll.spec.ts: "does not scroll the list when hovering a partially visible item at either edge". Fails when a pointer highlight also scrolls the item into view (centred).

### opening

1. `sel-471` **starts without a highlight after a pointer opening** (browser)
   Ours makes the first option active on every opening when nothing is selected.
2. `sel-472` **opens on the first item with ArrowDown** (browser)
3. `sel-473` **opens on the last item with ArrowUp** (browser)
   Reading: ours makes the first option active on opening, then ArrowUp moves on from there.
4. `sel-474` **scrolls the last item into view when opening with ArrowUp** (browser)
5. `sel-475` **opens past a disabled first item** (browser; covered)
   rewrite brn-select-list-conformance-keys.spec.ts: "opens past a disabled first item". As Base UI's list navigation (useListNavigation.ts:451-461), the opening highlight skips disabled items and later navigation does not. Failed before the select passed `skipDisabled: true` to its opening anchor. Model cases (first and last anchor past a disabled end, Enter open, and the relist path) in `model/brn-select-open-anchor.spec.ts`, each failing with `skipDisabled: false`.
6. `sel-476` **opens with %s without activating an item** (browser; covered)
   rewrite brn-select-list-conformance-keys.spec.ts: "opens with %s without activating an item". Fails when an Enter or Space open highlights nothing.
7. `sel-477` **starts fresh when reopened after Escape** (browser)
8. `sel-478` **opens on the selected item with %s** (browser)
9. `sel-479` **marks only the selected item as selected** (browser)
10. `sel-480` **reveals and highlights the selected item when opening** (browser; covered)
    rewrite brn-select-list-conformance-scroll.spec.ts: "reveals and highlights the selected item when opening". Fails with the runner's scroll-into-view and focus scrolling turned off.

### keyboard

1. `sel-481` **moves the highlight one item at a time with the arrow keys** (browser)
2. `sel-482` **moves focus along with the highlight** (browser; not applicable)
   Not applicable: the select keeps DOM focus on the trigger and marks the active option with `aria-activedescendant`; items never take focus.
3. `sel-483` **activates the highlighted item once with %s** (browser; covered)
   helm keyboard: "commits the active value and closes on Enter". helm keyboard: "commits the active value and closes on Space".
4. `sel-484` **does not submit a surrounding form** (browser; covered)
   rewrite brn-select-list-conformance-dismiss.spec.ts: "does not submit a surrounding form". Fails with the trigger's `type` set to `submit`.
5. `sel-485` **stops on a disabled item while navigating** (browser)
   Ours skips disabled options while navigating (`skipPredicate`), so a disabled option is never active.
6. `sel-486` **moves the highlight to the last and first items with End and Home** (browser)
7. `sel-487` **scrolls the last and first items into view with End and Home** (browser; covered)
   rewrite brn-select-list-conformance-scroll.spec.ts: "scrolls the last and first items into view with End and Home". Fails with the runner's scroll-into-view and focus scrolling turned off.
8. `sel-488` **moves to disabled ends with End and Home** (browser; covered)
   rewrite brn-select-list-conformance-keys.spec.ts: "moves to disabled ends with End and Home". Fails when End and Home skip disabled items.
9. `sel-489` **scrolls the highlighted item into view in both directions, only as far as needed** (browser; covered)
   rewrite brn-select-list-conformance-scroll.spec.ts: "scrolls the highlighted item into view in both directions, only as far as needed". Fails with `scrollIntoView({ block: 'center' })` in place of `'nearest'`.
10. `sel-490` **reveals an item reached by typing its label** (browser; covered)
    rewrite brn-select-list-conformance-scroll.spec.ts: "reveals an item reached by typing its label". Fails with the runner's scroll-into-view and focus scrolling turned off.
11. `sel-491` **starts a new typeahead search after a pause** (browser; covered)
    rewrite brn-select-list-conformance-keys.spec.ts: "starts a new typeahead search after a pause". Fails with a 5s typeahead reset.
12. `sel-492` **prevents the default scrolling of navigation keys** (browser; covered)
    rewrite brn-select-popup-conformance.spec.ts: "prevents the default scrolling of navigation keys".

### list boundaries

1. `sel-493` **stops past the first item** (browser)
   Ours wraps from the last option to the first (`withWrap()`).
2. `sel-494` **stops past the last item** (browser)
   Ours wraps from the last option to the first (`withWrap()`).
3. `sel-495` **scrolls the first item into view when wrapping past the last item** (browser; not applicable)
   Not applicable: the suite runs this only for a list that wraps; Base UI's select stops at the ends.
4. `sel-496` **keeps a single item reachable** (browser)
5. `sel-497` **opens and handles keys without losing focus when the list is empty** (browser; covered)
   rewrite brn-select-list-conformance-keys.spec.ts: "opens and handles keys without losing focus when the list is empty". Fails with the popup's tabindex removed (focus falls out of the select).
6. `sel-498` **does not activate anything when every item is disabled** (browser; covered)
   rewrite brn-select-list-conformance-keys.spec.ts: "does not activate anything when every item is disabled". Fails when the item's disabled state is ignored.

### dismissal

1. `sel-499` **closes on Escape without committing, and keeps focus on the trigger** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "closes on Escape without committing, and keeps focus on the trigger".
2. `sel-500` **closes on Tab without committing, and moves focus past the trigger** (browser; covered)
   helm keyboard: "closes without committing on Tab". The test does not check where focus goes; the trigger does not prevent the default of Tab.
3. `sel-501` **closes on Shift+Tab without committing, and moves focus to the element before the popup** (browser)
4. `sel-502` **closes on an outside press without committing** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "closes on an outside press without committing".
5. `sel-503` **closes on a real outside click that the page underneath does not receive** (browser; covered)
   rewrite brn-select-outside-click.spec.ts: "closes on a real outside click $name". A second case, not modal, shows that the page gets the click there. The modal case fails with `[modal]="false"`.
6. `sel-504` **closes when the trigger is clicked again** (browser; covered)
   rewrite brn-select-popup-conformance.spec.ts: "closes when the trigger is clicked again".
7. `sel-505` **closes only itself on Escape inside a dialog** (browser; covered)
   rewrite brn-select-list-conformance-dismiss.spec.ts: "closes only itself on Escape inside a dialog". Fails when the overlay tree gives Escape to the oldest open overlay (the dialog) in place of the newest.

## Shared suites: hiddenInputTypeTests and hiddenInputSizeTests

Called from SelectRoot.test.tsx.

1. `sel-506` **is hidden when the control takes no part in a form** (browser; covered)
   rewrite brn-select-hidden-input-type.spec.ts: "is hidden when the control takes no part in a form [sel-506]". Fails with the hidden input's type always null.
2. `sel-507` **is a text input when $name is set** (browser; covered)
   rewrite brn-select-hidden-input-type.spec.ts: "is a text input when $name is set [sel-507]". Fails with the hidden input's type always `hidden`.
3. `sel-508` **is a text input inside Field.Root** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-hidden-input-shape.spec.ts`: "is a text input inside Field.Root [sel-508]".
   Proof: fails when the shared `BrnFormControlInput` ignores the form control's `inField`; failed first, before select used the shared part (internals/getHiddenInputType.ts:16).
4. `sel-509` **stays focusable through inputRef** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-hidden-input-focusable.spec.ts`: "stays focusable through inputRef [sel-509]".
   Angular has no `inputRef` (Base UI internals/getHiddenInputType.ts:16); the opt-in root input `hiddenInputFocusable` (owner's decision) takes its place, and the test focuses the hidden input itself.
   Proof: fails when the root's inputs drop the `focusable` binding; failed first, before the option existed.
5. `sel-510` **grows from zero size to an on-screen 1px box when reported invalid** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-hidden-input-shape.spec.ts`: "grows from zero size to an on-screen 1px box when reported invalid [sel-510]".
   Proof: fails when the select's input drops `hiddenValue` (no pinned 0x0 style, no 1px grow from the member model's `shape`); failed first. Mechanism differs from Base UI (a model `shape` changed by `invalid-reported` instead of a style write), behaviour identical.

## Shared suite: popupFocusConformanceTests

Called from SelectPopup.test.tsx with `initialFocus: false`, `restoreFocus: 'tabbable'`, `triggerRole: 'combobox'` and `alwaysMounted: true`, so only the `finalFocus` half and the tabbable focus recovery run. Base UI renamed the suite from popupFocusPropsTests in v1.10.0 (#6488); sel-511 to sel-521 keep their titles. New tests the suite does not register for this config are left out: the screen reader press test (`immediateScreenReaderFocus` unset), four `initialFocus` tests, the eight `Tab order` tests (`focusTrap` unset) and the two `focus recovery` tests (`restoreFocus: 'popup'` only).

1. `sel-511` **focuses the first focusable element by default** (browser; not applicable)
   Not applicable: the suite skips `initialFocus` for the select (`initialFocus: false`).
2. `sel-512` **focuses the element of a ref** (browser; not applicable)
   Not applicable: the suite skips `initialFocus` for the select (`initialFocus: false`).
3. `sel-513` **focuses the right element when a function returns $name** (browser; not applicable)
   Not applicable: the suite skips `initialFocus` for the select (`initialFocus: false`).
4. `sel-514` **does not move focus when `false`** (browser; not applicable)
   Not applicable: the suite skips `initialFocus` for the select (`initialFocus: false`).
5. `sel-515` **passes the interaction type to a function, and does nothing when it returns undefined** (browser; not applicable)
   Not applicable: the suite skips `initialFocus` for the select (`initialFocus: false`).
6. `sel-516` **is not called again when the popup closes** (browser; not applicable)
   Not applicable: the suite skips `initialFocus` for the select (`initialFocus: false`).
7. `sel-517` **focuses the trigger by default** (browser; covered)
   rewrite brn-select-final-focus-conformance.spec.ts: "focuses the trigger by default". The select forwards `finalFocus` to the popover; closed with an item press. Fails with `finalFocus` forced to `false`.
8. `sel-518` **focuses the element of a ref** (browser; covered)
   rewrite brn-select-final-focus-conformance.spec.ts: "focuses the element of a ref". The select forwards `finalFocus` to the popover; closed with an item press. Fails when the select ignores its `finalFocus` input (always `true`).
9. `sel-519` **focuses the right element when a function returns $name** (browser; covered)
   rewrite brn-select-final-focus-conformance.spec.ts: "focuses the right element when a function returns $name". The select forwards `finalFocus` to the popover; closed with an item press. Fails when the select ignores its `finalFocus` input (always `true`).
10. `sel-520` **does not move focus when `false`** (browser; covered)
    rewrite brn-select-final-focus-conformance.spec.ts: "does not move focus when `false`". The select forwards `finalFocus` to the popover; closed with an item press. Fails when the select ignores its `finalFocus` input (always `true`).
    Changed upstream in v1.10.0: first waits until focus has moved into the popup before the close.
11. `sel-521` **passes the close type to a function** (browser; missing feature)
    Open: tried; `finalFocus` exists and its function receives the close type, but a mouse click on an item closes with close type `''` instead of `'mouse'`: the engine's `item-press` event carries no press (`brn-popover-model.ts:186`, `brn-popover-close-type.ts:27` returns null), so `brnCloseType` has no input. The keyboard half (Escape -> `'keyboard'`) works. Engine question, reported to the owner.
12. `sel-574` **uses the latest finalFocus target without moving focus while open** (browser; covered)
    rewrite brn-select-final-focus-conformance.spec.ts: "uses the latest finalFocus target without moving focus while open". New upstream since c89b313. The select forwards `finalFocus` to the popover; closed with an item press. Fails when the select ignores its `finalFocus` input (always `true`).
13. `sel-575` **clears the keyboard close type before a programmatic close in the next keepMounted session** (browser; covered)
    rewrite brn-select-keep-mounted-close-type.spec.ts: "clears the keyboard close type before a programmatic close in the next keepMounted session [sel-575]". New upstream since c89b313. Fails with a programmatic close (reason `none`) given the keyboard close type in `brn-popover-close-type.ts`.
14. `sel-576` **focuses the first tabbable element inside a target that is not focusable** (browser; gap)
    New upstream since c89b313.
15. `sel-577` **does not move focus when a function returns $name** (browser; covered)
    rewrite brn-select-final-focus-conformance.spec.ts: "does not move focus when a function returns $name". New upstream since c89b313. The select forwards `finalFocus` to the popover; closed with an item press. Fails when the select ignores its `finalFocus` input (always `true`).
16. `sel-578` **calls a function while the refs inside the popup are still set** (browser; covered)
    rewrite brn-select-final-focus-conformance.spec.ts: "calls a function while the refs inside the popup are still set". New upstream since c89b313. The select forwards `finalFocus` to the popover; closed with an item press. Fails when the select ignores its `finalFocus` input (always `true`).
17. `sel-579` **$name the focus ring of the trigger it returns to after a $closeWith close** (browser; gap)
    New upstream since c89b313.
18. `sel-580` **does not scroll the page to the trigger it returns focus to** (browser; gap)
    New upstream since c89b313. Open: tried; focus returns to the trigger, but through `focus()` without options (`brn-popover-focus-mover.ts:183`, `:187`), so `preventScroll` is not `true`. Engine question, reported to the owner.
19. `sel-581` **passes the close type of a click without a pointer type and $name** (browser; gap)
    New upstream since c89b313.

### focus recovery to a tabbable element

1. `sel-582` **moves focus to the last tabbable element in the popup when the focused element inside it is removed** (browser; gap)
   New upstream since c89b313. Open: tried; when the focused button inside the popup is removed, focus falls to the body. Base UI's select restores focus to a tabbable element (`restoreFocus: 'tabbable'`, `SelectPopup.test.tsx:1926`); the engine's focus keeper only recovers to the popup, and only in some cases (`brn-popover-focus-keeper.ts`). Engine question, reported to the owner.
2. `sel-583` **moves focus back to the tabbable element focused before a removed element that is not tabbable** (browser; gap)
   New upstream since c89b313. Open: tried; as sel-582, focus falls to the body instead of returning to `inside-1`. Engine question, reported to the owner.

## Shared suite: filterablePopupConformanceTests

Called from SelectFilterRoot.test.tsx.

### input focus on open

1. `sel-522` **focuses the input only for a mouse open: $pointerType** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-523` **focuses the input when a screen reader touch press opens** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### labels

1. `sel-524` **uses an explicit label from the $name** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

2. `sel-525` **does not highlight an item when a controlled open follows a keyboard open** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-526` **does not submit a surrounding form with Enter while nothing is highlighted** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "does not submit a surrounding form with Enter while nothing is highlighted".
4. `sel-527` **names the input "search" and leaves it out of a surrounding form** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `sel-528` **keeps the automatic highlight when typing moves it out from under the pointer** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### Space in the input

1. `sel-529` **activates the highlighted item while the input is empty** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "activates the highlighted item while the input is empty".
2. `sel-530` **does nothing while the input is empty and no item is highlighted** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "does nothing while the input is empty and no item is highlighted".
3. `sel-531` **types into a non-empty input with a highlighted item** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "types into a non-empty input with a highlighted item".

4. `sel-532` **does not highlight an item when a controlled open follows an ignored keyboard open** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### list focus

1. `sel-533` **returns focus to the input when a press focuses the list** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-534` **returns focus to the input when a touch press focuses the list after the touch ends** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `sel-535` **keeps focus on the list when a screen reader moves it there from the input** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
4. `sel-536` **leaves focus on the list when the input did not have it** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### while the popup animates out

1. `sel-537` **ignores %s in the input** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `sel-538` **ignores text typed in the input with $name** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### trigger relay

1. `sel-539` **moves focus to the input and highlights once for an arrow key on the trigger** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "moves focus to the input and highlights once for an arrow key on the trigger".
2. `sel-540` **moves typing on the trigger into the input** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "moves typing on the trigger into the input".

## Shared suite: positionerConformanceTests

Called from SelectPositioner.test.tsx with `stableState: false` and no Viewport.

1. `sel-573` **marks the anchor hidden while a scrolling ancestor clips it** (browser; covered)
   rewrite brn-select-anchor-hidden.spec.ts: "marks the anchor hidden while a scrolling ancestor clips it". New upstream since c89b313. Fails when the hide middleware's `referenceHidden` is read inverted.

### prop: $prop

1. `sel-541` **offsets the positioner when a number is specified** (browser; covered)
   rewrite brn-select-positioner-conformance.spec.ts: "offsets the positioner when a number is specified". Fails when a number offset resolves to 0.
2. `sel-542` **offsets the positioner when a function is specified** (browser; covered)
   rewrite brn-select-positioner-conformance.spec.ts: "offsets the positioner when a function is specified". Fails when a function offset resolves to 0.
3. `sel-543` **reads $description inside the function** (browser; covered)
   rewrite brn-select-positioner-conformance.spec.ts: "reads $description inside the function". Fails with the raw physical side in the data (logical cases) and with the data read from the initial placement (flip cases).

4. `sel-544` **rests exactly at collisionPadding from the colliding edge** (browser; covered)
   rewrite brn-select-positioner-conformance.spec.ts: "rests exactly at collisionPadding from the colliding edge". `fallbackAxisSide: 'none'` as upstream's `collisionAvoidance`, on the select's new `fallbackAxisSide` input. Fails with the collision padding raised by 5000px.
5. `sel-545` **places the popup on the default side when it fits** (browser; covered)
   rewrite brn-select-positioner-conformance.spec.ts: "places the popup on the default side when it fits". Fails when a rendered bottom side reports top.

### prop: collisionAvoidance

1. `sel-546` **uses the dropdown default when the prop is not set** (browser; covered)
   rewrite brn-select-positioner-conformance.spec.ts: "uses the dropdown default when the prop is not set". Fails with flipping turned off.
2. `sel-547` **uses the prop over the default** (browser; covered)
   rewrite brn-select-positioner-conformance.spec.ts: "uses the prop over the default". Uses the select's new `fallbackAxisSide` input, forwarded to the popover. Fails with flipping turned off, and with the fallback axis direction forced to none.

3. `sel-548` **passes the same state object while nothing it holds changes** (browser; not applicable)
   Not applicable: the select calls the suite with `stableState: false`, which skips it.
4. `sel-549` **uses transform positioning without Viewport** (browser; not applicable)
   Not applicable: positioning is the CDK overlay's, which writes its own styles.
5. `sel-550` **uses top/left positioning with Viewport** (browser; not applicable)
   Not applicable: the suite runs this only with a Viewport part; the select has none.
6. `sel-551` **updates positioning when Viewport mounts and unmounts** (browser; not applicable)
   Not applicable: the suite runs this only with a Viewport part; the select has none.

## Shared suite: popupDismissConformanceTests

Called from SelectRoot.test.tsx since v1.10.0 (#6488), with the popupConformanceTests config plus `outsidePressEvent: { mouse: 'sloppy', touch: 'sloppy' }` and `ignoresElementsAddedWhileOpen: true`. Its IME tests that existed before are sel-424 and sel-425. Blocks the suite does not register for this config are left out: the two-instance tests (`opensAlongsideOtherInstances` unset), "stays open on an outside click" (`outsidePressEvent: false` only), the `mouse: 'intentional'` tests and the `touch: 'intentional'` tests.

### Escape key

1. `sel-584` **prevents the default action of the Escape key that closes it** (browser; covered)
   rewrite brn-select-dismiss-conformance.spec.ts: "prevents the default action of the Escape key that closes it". New upstream since c89b313. Fails with the overlay tree's Escape keydown listener returning early.
2. `sel-585` **passes the Escape keydown to onOpenChange** (browser; covered)
   rewrite brn-select-dismiss-conformance.spec.ts: "passes the Escape keydown to onOpenChange". New upstream since c89b313. Fails with the overlay tree's Escape keydown listener returning early.
3. `sel-586` **keeps the default action of an Escape key whose close is canceled** (browser; covered)
   rewrite brn-select-dismiss-conformance.spec.ts: "keeps the default action of an Escape key whose close is canceled". New upstream since c89b313. Fails with the overlay tree's Escape keydown listener returning early.

### IME composition

1. `sel-587` **dismisses on an Escape after the composition ends** (browser; covered)
   rewrite brn-select-dismiss-conformance.spec.ts: "dismisses on an Escape after the composition ends". New upstream since c89b313. Fails with the overlay tree's Escape keydown listener returning early. The composing Escape is ignored synchronously, so the test settles change detection in place of upstream's 10 ms wait; that part fails with the overlay tree's isComposing check removed.
2. `sel-588` **$name** (browser; gap)
   New upstream since c89b313.
   Two cases: "preserves a reopened popup when the composition ends right before the Escape" and "dismisses a reopened popup when the composition ended while it was closed".
   Open: the second case passes (brn-select-dismiss-press.spec.ts: "dismisses a reopened popup when the composition ended while it was closed"). The first does not: the engine does not keep a composition pending for the 5 ms after its end. Engine question.

### outside press

1. `sel-589` **closes on an outside click** (browser; covered)
   rewrite brn-select-dismiss-conformance.spec.ts: "closes on an outside click". New upstream since c89b313. Fails with the overlay tree's click listener returning early.
2. `sel-590` **stays open on a click inside the popup** (browser; covered)
   rewrite brn-select-dismiss-conformance.spec.ts: "stays open on a click inside the popup". New upstream since c89b313. Fails when every click calls the outside press of every open overlay.
3. `sel-591` **closes on an outside press that a listener on its target stops** (browser; covered)
   rewrite brn-select-dismiss-conformance.spec.ts: "closes on an outside press that a listener on its target stops". New upstream since c89b313. Fails with the overlay tree's click listener returning early.
4. `sel-592` **$name on a press on $on of a scrolling outside element** (browser; covered)
   rewrite brn-select-dismiss-press.spec.ts: "closes $closes on a press on $on of a scrolling outside element". Fails when the scrollbar counts as outside content.
5. `sel-593` **closes on a press on $name when rendered in a shadow root** (browser; covered)
   rewrite brn-select-dismiss-press.spec.ts: "closes on a press on %s when rendered in a shadow root". Fails when outside presses do not close. It does not need the listeners on the shadow root: the document hears a composed press.
6. `sel-594` **registers its document touch listeners as passive** (browser; covered)
   rewrite brn-select-dismiss-press.spec.ts: "registers its document touch listeners as passive". Fails with the touch listeners registered non-passive.
7. `sel-595` **does not cancel the default action of an outside touchmove** (browser; covered)
   rewrite brn-select-dismiss-conformance.spec.ts: "does not cancel the default action of an outside touchmove". New upstream since c89b313. Fails with the overlay tree's touchmove listener registered non-passive and calling preventDefault.
8. `sel-596` **stays open on a click on an element added to the page while open** (browser; covered)
   rewrite brn-select-dismiss-press.spec.ts: "stays open on a click on an element added to the page while open". Was red before the select ignored added elements (`ignoresAdded`).
9. `sel-597` **closes on the outside $pointerType press, before its click** (browser; covered)
   rewrite brn-select-dismiss-press.spec.ts: "closes on the outside %s press, before its click". Fails with the outside press policy of the other components (`brnDragOutsidePress`).
10. `sel-598` **closes as soon as an outside touch moves more than 10px** (browser; covered)
    rewrite brn-select-dismiss-press.spec.ts: "closes as soon as an outside touch moves more than 10px". Fails with the outside press policy of the other components (`brnDragOutsidePress`).
11. `sel-599` **$name when an outside touch that moved $distance px ends** (browser; covered)
    rewrite brn-select-dismiss-press.spec.ts: "$name when an outside touch that moved $distance px ends". Fails with the outside press policy of the other components (`brnDragOutsidePress`).
12. `sel-600` **ignores a touch that began before the popup reopened and moves $distance px** (browser; covered)
    rewrite brn-select-dismiss-press.spec.ts: "ignores a touch that began before the popup reopened and moves %s px". Fails with the outside press policy of the other components (`brnDragOutsidePress`).
13. `sel-601` **closes on the mouse event that follows an outside tap, not on its pointerdown** (browser; covered)
    rewrite brn-select-dismiss-press.spec.ts: "closes on the mouse event that follows an outside tap, not on its pointerdown". Fails with the outside press policy of the other components (`brnDragOutsidePress`).
14. `sel-602` **$name on a mouse event $heldFor ms into an outside touch that has not ended** (browser; covered)
    rewrite brn-select-dismiss-press.spec.ts: "$name on a mouse event $heldFor ms into an outside touch that has not ended". Fails with the outside press policy of the other components (`brnDragOutsidePress`).
15. `sel-603` **stays open when a touch that starts inside the popup moves away** (browser; covered)
    rewrite brn-select-dismiss-conformance.spec.ts: "stays open when a touch that starts inside the popup moves away". New upstream since c89b313. Fails when a touch drag counts every open overlay as pressed outside.

## Shared suite: portalConformanceTests

Called from SelectPortal.test.tsx since v1.10.0, without `exhaustive`, so the `container resolution` and `prop: render` blocks (14 tests) are left out.

### prop: container

1. `sel-604` **renders the popup inside an element** (browser; covered)
   rewrite brn-select-portal-conformance.spec.ts: "renders the popup inside an element". New upstream since c89b313. Fails when the portal ignores its container.
2. `sel-605` **renders the popup inside the element of a ref** (browser; covered)
   rewrite brn-select-portal-conformance.spec.ts: "renders the popup inside the element of a template reference on $name". New upstream since c89b313. The Angular form of a ref is a template reference variable, on an ancestor or a later sibling. Fails when the portal ignores its container.
3. `sel-606` **renders the popup inside a container that is set after the first render** (browser; covered)
   rewrite brn-select-portal-conformance.spec.ts: "renders the popup inside a container that is set after the first render". New upstream since c89b313. Fails when the portal ignores its container.
4. `sel-607` **moves the popup when the container changes** (browser; covered)
   rewrite brn-select-portal-conformance.spec.ts: "moves the popup when the container changes [sel-607]". New upstream since c89b313. Zone and zoneless; fails with the portal ignoring container changes (`brn-popover-portal.ts` ngOnChanges returning early).
5. `sel-608` **mounts only inside the ref of $name attached in the same commit (strict: $strict)** (browser; covered)
   rewrite brn-select-portal-conformance.spec.ts: "mounts only inside the template reference of $name created in the same pass". New upstream since c89b313. The Angular form of a ref attached in the same commit; zone and zoneless. Fails when the portal ignores its container.

### event propagation

1. `sel-609` **dispatches a nested popup click once per ancestor (stopPropagation: $stopPropagation)** (browser; react-only: packages/react/test/portalConformanceTests.tsx:248-276, counts React synthetic click handlers on a nested portal, the outer portal and a React-tree ancestor; React delivers events through a portal to its React-tree ancestors. Angular has no synthetic event tree: a DOM event in a portalled popup bubbles only through its DOM ancestors)
   New upstream since c89b313. Closed as react-only, by the owner's decision.
2. `sel-610` **dispatches a bubbling event from the popup to React ancestors once** (browser; react-only: packages/react/test/portalConformanceTests.tsx:278-285, a React `onClick` on a React-tree ancestor outside the portal receives the popup click once; Angular has no equivalent of React-tree propagation through a portal)
   New upstream since c89b313. Closed as react-only, by the owner's decision.
3. `sel-611` **dispatches a bubbling event from the popup to the portal element once** (browser; react-only: packages/react/test/portalConformanceTests.tsx:287-294, a React `onClick` on the portal element (Select.Portal renders a div) receives the popup click once; the Angular portal is a structural directive with no portal div element, and no React double dispatch to guard against)
   New upstream since c89b313. Closed as react-only, by the owner's decision.

# ng-primitives select tests

ng-primitives' select can hold a search input (`NgpSelectInput`) and supports virtual scrolling; ours has neither.

## native-select-forms.test.ts

1. `ngsel-1` **disables the select when the form control is disabled** (browser; not applicable)
   Not applicable: the native select is its own component in spartan (`libs/helm/native-select`), not this select.
2. `ngsel-2` **re-enables the select when the form control is enabled** (browser; not applicable)
   Not applicable: the native select is its own component in spartan (`libs/helm/native-select`), not this select.
3. `ngsel-3` **stays disabled when its own disabled input is turned off but the control is disabled** (browser; not applicable)
   Not applicable: the native select is its own component in spartan (`libs/helm/native-select`), not this select.
4. `ngsel-4` **disables the select from the ngpNativeSelectDisabled input** (browser; not applicable)
   Not applicable: the native select is its own component in spartan (`libs/helm/native-select`), not this select.
5. `ngsel-5` **disables the select when the field is disabled** (browser; not applicable)
   Not applicable: the native select is its own component in spartan (`libs/helm/native-select`), not this select.

## select-component.test.ts

1. `ngsel-6` **renders the placeholder when no value is selected** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should render with placeholder when no value is selected".
2. `ngsel-7` **opens the dropdown on click and selects an option** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "opens on click and selects an option".
3. `ngsel-8` **closes the dropdown after selecting an option in single mode** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "closes the popup when an option is selected in single mode".
4. `ngsel-9` **does not open the dropdown when disabled** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should not open when clicked and disabled".
5. `ngsel-10` **emits valueChange when the user selects an option** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "opens on click and selects an option".
6. `ngsel-11` **allows multiple selection when [multiple] is true** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should accumulate selected values and stay open".
7. `ngsel-12` **renders an empty message when no options are provided** (browser; missing feature)
   No empty part in the select.
8. `ngsel-13` **reflects an externally bound [value] input** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should update the selected value when the value input changes".
9. `ngsel-14` **closes the dropdown on outside click and re-opens cleanly** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "closes on an outside click and re-opens cleanly".

## select-dropdown-press.test.ts

### without an input

1. `ngsel-15` **stays open and keeps focus on the select when non-focusable content is pressed** (browser; covered)
   rewrite brn-select-popup-content.ngp.spec.ts: "stays open when non-focusable content is pressed, and the arrow keys still move the highlight". Recorded difference: DOM focus is in the popup, as in Base UI (`packages/react/src/select/root/SelectRoot.test.tsx:5025`), where ng-primitives keeps it on the select. Fails when the popup cannot take focus.
2. `ngsel-16` **stays open when the press lands between two buttons** (browser; covered)
   rewrite brn-select-popup-content.ngp.spec.ts: "stays open when the press lands between two buttons". Recorded difference: DOM focus is in the popup, as in Base UI (`packages/react/src/select/root/SelectRoot.test.tsx:5025`), where ng-primitives keeps it on the select. Fails when the popup cannot take focus.
3. `ngsel-17` **runs a button and stays open, with focus still on the select** (browser; covered)
   rewrite brn-select-popup-content.ngp.spec.ts: "runs a button and stays open, with the focus on the button". Recorded difference: the pressed control takes the focus, as the browser does by itself, where ng-primitives keeps it on the select. Fails when the popup prevents the default of a press.
4. `ngsel-18` **toggles a checkbox and stays open, with focus still on the select** (browser; covered)
   rewrite brn-select-popup-content.ngp.spec.ts: "toggles a checkbox and stays open, with the focus on the checkbox". Recorded difference: the pressed control takes the focus, as the browser does by itself, where ng-primitives keeps it on the select. Fails when the popup prevents the default of a press.
5. `ngsel-19` **lets a text field inside the dropdown take focus** (browser; covered)
   rewrite brn-select-popup-content.ngp.spec.ts: "lets a text field inside the popup take focus". Fails when the popup prevents the default of a press.
6. `ngsel-20` **still closes on an outside click** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "closes on an outside click and re-opens cleanly".

### with an input

1. `ngsel-21` **stays open and keeps focus on the input when non-focusable content is pressed** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `ngsel-22` **stays open when the press lands between two buttons** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `ngsel-23` **runs a button and stays open, with focus still on the input** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
4. `ngsel-24` **keeps focus on the input when an option is pressed** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `ngsel-25` **still closes on an outside click** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### rendered inside the select

1. `ngsel-26` **stays open when non-focusable content is pressed** (browser; covered)
   rewrite brn-select-rendered-inside.spec.ts: "stays open when non-focusable content is pressed". Recorded difference: DOM focus is in the popup, as in Base UI, where ng-primitives keeps it on the select.
2. `ngsel-27` **selects a pressed option and closes** (browser; covered)
   rewrite brn-select-rendered-inside.spec.ts: "selects a pressed option and closes".
3. `ngsel-28` **leaves the keys of a text field to the field** (browser; covered)
   rewrite brn-select-popup-content.ngp.spec.ts: "leaves the keys of a text field to the field". Recorded difference from Base UI, where the list takes the letters (`packages/react/src/utils/popups/interactions/useTypeahead.ts:112`): the owner chose ng-primitives' behaviour, because a field nobody can type in is of no use. brn-select-text-field.spec.ts: "differs from Base UI (useTypeahead.ts:112), where the list takes the letters". Fails when the popup reports the key as pressed in the list.

## select-focus-restore.test.ts

1. `ngsel-29` **returns focus to the select after a mouse pick** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "returns focus to the trigger after a mouse pick".
2. `ngsel-30` **returns focus to the select on Escape** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "returns focus to the trigger on Escape".
3. `ngsel-31` **returns focus to the select on an outside click on empty space** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "returns focus to the trigger on an outside click on empty space".
4. `ngsel-32` **leaves focus on a control the outside click landed on** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "leaves focus on a control the outside click landed on". Fails in a modal select.

## select-forms.test.ts

1. `ngsel-33` **binds with [(ngModel)] two-way** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "binds with [(ngModel)] two-way".
2. `ngsel-34` **reflects initial form control value** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "reflects initial form control value".
3. `ngsel-35` **updates form control on user selection and DOM on setValue** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "updates form control on user selection and DOM on setValue".
4. `ngsel-36` **reflects disabled state from the form control** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "reflects disabled state from the form control".
5. `ngsel-37` **treats a select disabled only through its form control status as disabled** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "reflects disabled state from the form control".
6. `ngsel-38` **does not loop writeValue back through onChange (regression)** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "does not loop writeValue back through onChange (regression)".
7. `ngsel-39` **supports multiple selection bound to a FormControl<string[]>** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "supports multiple selection bound to a FormControl<string[]>".
8. `ngsel-40` **marks the control as touched on blur** (browser; covered)
   rewrite brn-select-touched.spec.ts: "marks the control as touched on blur". Untouched while the popup is open, touched once an outside press closes it.

## select-haspopup.test.ts

1. `ngsel-41` **sets no aria-haspopup with a search input in the dropdown** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `ngsel-42` **keeps the host's static aria-haspopup with a search input in the dropdown** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### in dev mode

1. `ngsel-43` **warns when a search input is composed with %s on the select** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
2. `ngsel-44` **stays silent when %s announces the dialog** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
3. `ngsel-45` **stays silent without an ngpSelectList, where the dropdown is a listbox** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

## select-modal.test.ts

1. `ngsel-46` **makes the rest of the page inert, but not the select** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "covers the page but not the trigger or the popup, where ng-primitives makes the page inert". Recorded difference: a backdrop with a hole for the trigger, as in Base UI (`packages/react/src/select/positioner/SelectPositioner.tsx:266`). Fails in a non-modal select, and without the hole.
2. `ngsel-47` **keeps the select usable, so clicking it closes the dropdown** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "closes on a click on the trigger of a modal select". Fails without the hole in the backdrop.
3. `ngsel-48` **closes on a click outside without letting the click through** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "closes on a click outside without letting the click through". Fails in a non-modal select.
4. `ngsel-49` **lets the click through when it is not modal** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "lets the click through when it is not modal". Fails in a modal select.
5. `ngsel-50` **moves on to the next field on Tab** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "moves on to the next field on Tab". Fails when the popup does not send the Tab to the popover.
6. `ngsel-51` **moves on to the next field on Tab from the search input** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "moves on to the next field on Tab from the search input".
7. `ngsel-52` **moves on to the next field on Tab from a search input rendered inside the select** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "moves on to the next field on Tab from a search input rendered inside the select".
8. `ngsel-53` **can be made modal from the config** (browser; covered)
   rewrite brn-select-modal.spec.ts: "can be made modal from the config". `provideBrnSelectConfig({ modal })`; the default is `true` as Base UI (`select/root/SelectRoot.tsx:88`), where ng-primitives starts non-modal.

## select-primitive.test.ts

### Basic functionality

1. `ngsel-54` **should render with placeholder when no value is selected** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should render with placeholder when no value is selected".
2. `ngsel-55` **should have correct ARIA attributes when closed** (browser; covered)
   rewrite brn-select-1x-keyboard.spec.ts: "omits aria-controls while collapsed". The trigger is a `button`, so it is focusable without the `tabindex` ng-primitives sets; ours writes it as well.
3. `ngsel-56` **should open dropdown when clicked** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should open when clicked and close when clicked again".
4. `ngsel-57` **should close dropdown when clicked again** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should open when clicked and close when clicked again".
5. `ngsel-58` **should set aria-expanded="false" as soon as closing starts, before the exit animation ends** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "should set aria-expanded="false" as soon as closing starts, before the exit animation ends". Fails when `aria-expanded` lasts until the exit ends.
6. `ngsel-59` **should render all options when dropdown is open** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should render all options when the popup is open".
7. `ngsel-60` **should select option and close dropdown when option is clicked** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "closes the popup when an option is selected in single mode".
8. `ngsel-61` **should update selected value when value input changes** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should update the selected value when the value input changes".

### Keyboard navigation

1. `ngsel-62` **should open dropdown when ArrowDown is pressed** (browser; covered)
   rewrite brn-select-1x-keyboard.spec.ts: "opens on ArrowDown".
2. `ngsel-63` **should open dropdown when ArrowUp is pressed** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "opens the popup on ArrowUp, on the last option".
3. `ngsel-64` **should activate the last option when ArrowUp opens the dropdown** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "opens the popup on ArrowUp, on the last option".
4. `ngsel-65` **should scroll the last option into view when ArrowUp opens the dropdown** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "should scroll the last option into view when ArrowUp opens the popup". It also shows that the scroll count of ngsel-66 sees a scroll. Fails when the highlight scrolls nothing into view.
5. `ngsel-66` **should not scroll when ArrowUp opens a dropdown with no activatable option** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "should not scroll when ArrowUp opens a popup without options". It counts scroll events of the page and the popup on a page that can scroll. Fails when the opening scrolls the page.
6. `ngsel-67` **should keep the selected option active when ArrowUp opens the dropdown** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should keep the selected option active when ArrowUp opens the popup".
7. `ngsel-68` **should open dropdown when Enter is pressed** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should open the popup when %s is pressed".
8. `ngsel-69` **should open dropdown when Space is pressed** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should open the popup when %s is pressed".
9. `ngsel-70` **should navigate through options with arrow keys when dropdown is open** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should navigate options with ArrowUp".
10. `ngsel-71` **should select active option when Enter is pressed** (browser; covered)
    rewrite brn-select-1x-keyboard.spec.ts: "commits the active value and closes on Enter".
11. `ngsel-72` **should jump to first option when Home is pressed** (browser; covered)
    rewrite brn-select-ng-listbox.spec.ts: "should navigate to first option with Home key".
12. `ngsel-73` **should jump to last option when End is pressed** (browser; covered)
    rewrite brn-select-ng-listbox.spec.ts: "should navigate to last option with End key".

### Multiple selection

1. `ngsel-74` **should allow multiple selections** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should accumulate selected values and stay open".
2. `ngsel-75` **should show data-multiple attribute when multiple is enabled** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should show data-multiple attribute when multiple is enabled". On the trigger; ng-primitives has it on the root, which is its trigger.

### Disabled state

1. `ngsel-76` **should have correct attributes when disabled** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "disables the native button, where ng-primitives sets aria-disabled". Recorded difference: the trigger is always a `<button>`, so the native `disabled` says it. Fails with `aria-disabled` in its place.
2. `ngsel-77` **should update aria-disabled when the disabled state changes** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "follows the disabled state when it changes". Recorded difference as ngsel-76. Fails with `aria-disabled` in its place.
3. `ngsel-78` **should expose a read-only view of the disabled state on the injected state** (browser; covered)
   rewrite brn-select-injected-state.ngp.spec.ts: "should expose a read-only view of the disabled state on the injected state". The injected state is `BrnSelectStore`; `control.disabled` is a read-only signal.
4. `ngsel-79` **should carry aria-disabled while closed and hand the disabled state over to ngpSelectInput while open** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `ngsel-80` **should set aria-disabled on a disabled option and follow its disabled input** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should set aria-disabled on a disabled option and follow its disabled input". An enabled option carries no `aria-disabled`, as in Base UI; ng-primitives writes `false`.
6. `ngsel-81` **should disable every option while the select is disabled** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should not select an option on click when the select is disabled". An enabled option carries no `aria-disabled`, as in Base UI; ng-primitives writes `false`.
7. `ngsel-82` **should not open dropdown when clicked and disabled** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should not open when clicked and disabled".
8. `ngsel-83` **should not respond to keyboard events when disabled** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should not respond to keyboard events when disabled".

### Focus management

1. `ngsel-84` **should close dropdown when focus is lost** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "should close when focus moves out of a non-modal select". Fails when the popover does not hear that focus left.

### Mouse interactions

1. `ngsel-85` **should activate option on pointer enter** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should activate option on pointer enter".
2. `ngsel-86` **should deactivate option on pointer leave** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should deactivate option on pointer leave".

### Keyboard focus ring

1. `ngsel-87` **should set data-focus-visible on the option the keyboard makes active** (browser; covered)
   rewrite brn-select-focus-visible.ngp.spec.ts: "should set data-focus-visible on the option the keyboard makes active".
2. `ngsel-88` **should clear data-focus-visible when the pointer makes another option active** (browser; covered)
   rewrite brn-select-focus-visible.ngp.spec.ts: "should clear data-focus-visible when the pointer makes another option active".
3. `ngsel-89` **should set data-focus-visible again on a keyboard move after the pointer** (browser; covered)
   rewrite brn-select-focus-visible.ngp.spec.ts: "should set data-focus-visible again on a keyboard move after the pointer".

### Activated output

1. `ngsel-90` **should emit activated when option with value is clicked** (browser; covered)
   rewrite brn-select-activated.ngp.spec.ts: "should emit activated when option with value is clicked". No `activated` output: the app listens to the `click` of the item, which the select also sends for Enter (command `click-item`). Base UI has no such output either (`select/item/SelectItem.tsx:129`, `onClick`).
2. `ngsel-91` **should emit activated when option without value is clicked** (browser; covered)
   rewrite brn-select-activated.ngp.spec.ts: "should emit activated when option without value is clicked". No `activated` output: the app listens to the `click` of the item, which the select also sends for Enter (command `click-item`). Base UI has no such output either (`select/item/SelectItem.tsx:129`, `onClick`). The value becomes `null`, where ng-primitives sets `undefined`.
3. `ngsel-92` **should emit activated when Enter is pressed on option with value** (browser; covered)
   rewrite brn-select-activated.ngp.spec.ts: "should emit activated when Enter is pressed on option with value". No `activated` output: the app listens to the `click` of the item, which the select also sends for Enter (command `click-item`). Base UI has no such output either (`select/item/SelectItem.tsx:129`, `onClick`).
4. `ngsel-93` **should emit activated when Enter is pressed on option without value** (browser; covered)
   rewrite brn-select-activated.ngp.spec.ts: "should emit activated when Enter is pressed on option without value". No `activated` output: the app listens to the `click` of the item, which the select also sends for Enter (command `click-item`). Base UI has no such output either (`select/item/SelectItem.tsx:129`, `onClick`). The value becomes `null`, where ng-primitives sets `undefined`.
5. `ngsel-94` **should emit activated for each click on the same option** (browser; covered)
   rewrite brn-select-activated.ngp.spec.ts: "should emit activated for each click on the same option". No `activated` output: the app listens to the `click` of the item, which the select also sends for Enter (command `click-item`). Base UI has no such output either (`select/item/SelectItem.tsx:129`, `onClick`).

### ARIA attributes

1. `ngsel-95` **should carry its id on the host** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "should carry its id on the trigger". Fails with another id.
2. `ngsel-96` **should have correct aria-controls when dropdown is open** (browser; covered)
   rewrite brn-select-1x-keyboard.spec.ts: "links the trigger to the listbox via aria-controls while expanded".
3. `ngsel-97` **should have correct aria-activedescendant when option is active** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "moves DOM focus to the active option, where ng-primitives points aria-activedescendant at it". Recorded difference: DOM focus is on the active option, as in Base UI (`packages/react/src/select/item/SelectItem.test.tsx:243`), where ng-primitives keeps it on the select or its list. Fails with an `aria-activedescendant`.
4. `ngsel-98` **should validate aria-activedescendant when the active option is filtered out while open** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `ngsel-99` **should clear aria-activedescendant when filtering to no options while open** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
6. `ngsel-100` **should not validate changed options while closed** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
7. `ngsel-101` **should set aria-selected on selected options** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should set aria-selected on selected options".
8. `ngsel-102` **should have listbox role on dropdown** (browser; covered)
   rewrite brn-select-1x-keyboard.spec.ts: "opens on ArrowDown".
9. `ngsel-103` **should set aria-multiselectable="false" on the dropdown in single selection mode** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "leaves aria-multiselectable out in single mode, where ng-primitives writes false". Recorded difference as nglb-25. Fails when it is always set.
10. `ngsel-104` **should set aria-multiselectable="true" on the dropdown in multiple selection mode** (browser; covered)
    rewrite brn-select-listbox.ngp.spec.ts: "should set aria-multiselectable when multiple". Fails without the attribute.
11. `ngsel-105` **should have option role on options** (browser; covered)
    rewrite brn-select-ng-listbox.spec.ts: "sets role="listbox" on the popup and role="option" on each option".

### Virtual Scrolling › Virtual Scrolling Integration

1. `ngsel-106` **should use allOptions for active descendant count instead of DOM options** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
2. `ngsel-107` **should call custom scroll function when opening dropdown with selected item** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
3. `ngsel-108` **should handle keyboard navigation with virtual indices** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
4. `ngsel-109` **should select options by index when virtual scrolling is used** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
5. `ngsel-110` **should support option selection with Enter key using virtual indices** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
6. `ngsel-111` **should handle pointer events correctly with virtual indices** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
7. `ngsel-112` **should find selected option from allOptions when opening dropdown** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
8. `ngsel-113` **should handle keyboard navigation across large virtual datasets** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
9. `ngsel-114` **should wrap navigation correctly with virtual scrolling** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).

### Virtual Scrolling › Virtual Scrolling with Multiple Selection

1. `ngsel-115` **should support multiple selection with virtual scrolling** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
2. `ngsel-116` **should show selected state for virtual options in multi-select** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
3. `ngsel-117` **should handle keyboard selection in multi-select with virtual scrolling** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).

### Virtual Scrolling › Custom Scroll Function Integration

1. `ngsel-118` **should call custom scroll function when opening with preselected value** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
2. `ngsel-119` **should not call default scrollIntoView when custom scroll function is provided** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
3. `ngsel-120` **should handle Home and End keys with virtual scrolling** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).

### Virtual Scrolling › Edge Cases and Error Handling

1. `ngsel-121` **should handle empty allOptions gracefully** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
2. `ngsel-122` **should fall back to DOM options when allOptions is not provided** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
3. `ngsel-123` **should handle mismatched allOptions and rendered options** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
4. `ngsel-124` **should handle selection state correctly with virtual options** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
5. `ngsel-125` **should handle rapid keyboard navigation without errors** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
6. `ngsel-126` **should preserve scroll position when dropdown reopens** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).
7. `ngsel-127` **should handle single item in allOptions** (browser; missing feature)
   No virtual scrolling support (`allOptions`, a custom scroll function).

### openChange events

1. `ngsel-128` **should emit when clicking outside** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should emit when clicking outside".
2. `ngsel-129` **should emit when pressing Escape key** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should emit when pressing Escape key".
3. `ngsel-130` **should emit on outside click after selecting an option in multi-select** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should emit on outside click after selecting an option in multi-select".
4. `ngsel-131` **should emit on Escape key after selecting an option in multi-select** (browser; covered)
   rewrite brn-select-ng-select.spec.ts: "should emit on Escape key after selecting an option in multi-select".
5. `ngsel-132` **should emit openChange false when destroyed while open** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "emits nothing when destroyed while open, unlike ng-primitives". Recorded difference, by choice: Angular would let `ngOnDestroy` emit, and ng-primitives does so there (`select-portal-state.ts:27`). A removed select did not close, so it reports no change. A parent that lives on keeps its `open` value, so the select comes back open when it is rendered again ("comes back open when a parent that kept its open value renders it again"). Fails when the destroy emits.
6. `ngsel-133` **should not emit openChange on destroy when already closed** (browser; covered)
   rewrite brn-select-lifecycle.ngp.spec.ts: "should not emit openChange on destroy when already closed". Fails when the destroy emits.

### NgpSelectInput

1. `ngsel-134` **should render input inside dropdown** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "renders the input inside the dropdown".
2. `ngsel-135` **should focus input on dropdown open** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "focuses the input on open".
3. `ngsel-136` **should click option to select** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
4. `ngsel-137` **should return focus to the trigger when clicking an option in a single select** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `ngsel-138` **should keep focus in the input when clicking an option in a multiple select** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
6. `ngsel-139` **should reset search when dropdown closes** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-query.spec.ts`: "should reset search when dropdown closes".
   Recorded difference: the provider proposes the empty query with reason `popup-close` once the popup is hidden, as in Base UI (`packages/react/src/filter-dropdown/root/useFilterDropdownCloseQuery.ts:30-48`), so the app needs no handler; in ng-primitives the test app clears its search in its own open-change handler (`packages/ng-primitives/select/src/select/tests/select-primitive.test.ts:2344-2349`). Fails when closing leaves the query in place.
7. `ngsel-140` **should have combobox role on select trigger when closed** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
8. `ngsel-141` **should transfer combobox role to input when opened** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
9. `ngsel-142` **should restore combobox role to select when input closes** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### NgpSelectInput › ARIA roles with ngpSelectList

1. `ngsel-143` **should give dropdown role=dialog when ngpSelectList is present** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "gives the dropdown role=dialog when a list is present".
2. `ngsel-144` **should give ngpSelectList element role=listbox** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "gives the list role=listbox".
3. `ngsel-145` **should point aria-controls at the list rather than the dropdown** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-parts.spec.ts`: "points aria-controls of the input at the list rather than the dropdown".
4. `ngsel-146` **should put aria-multiselectable on the list rather than the dialog** (browser; missing feature)
   No filterable select: the select has no search input inside its content.
5. `ngsel-147` **should point the trigger aria-controls at the list when there is no input** (browser; missing feature)
   No filterable select: the select has no search input inside its content.

### NgpSelectInput › Keyboard navigation from the input

1. `ngsel-148` **should navigate through options with arrow keys** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "navigates through options with arrow keys".
   Recorded difference: a pointer open highlights no option, as in Base UI (`packages/react/test/filterablePopupConformanceTests.tsx:249-261`), where ng-primitives makes the first option active; the test presses ArrowDown first. Fails when ArrowDown from the input does not move the highlight.
2. `ngsel-149` **should keep aria-activedescendant in sync with the active option** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "keeps aria-activedescendant in sync with the active option".
3. `ngsel-150` **should select the active option when Enter is pressed** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "selects the active option when Enter is pressed".
4. `ngsel-151` **should keep focus in the input when Enter is pressed with no option to select** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "keeps focus in the input when Enter is pressed with no option to select".
   Recorded difference: the input keeps `role="searchbox"` and has no `aria-expanded`, as in Base UI (`packages/react/src/select/filter-root/SelectFilterRoot.test.tsx:158`); ng-primitives makes it a combobox (see ngsel-140 to 142, open for the owner). Enter with nothing highlighted is blocked (`packages/react/src/filter-dropdown/utils/getFilterKeyAction.ts:57-59`).
5. `ngsel-152` **should keep focus in the input when Enter activates an option without a value** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "selects an option without a value and closes on Enter, where ng-primitives keeps it open".
   Recorded difference: an item without a value has the value `null` in Base UI (`packages/react/src/select/item/SelectItem.tsx:35`), so Enter selects it and the single select closes; ng-primitives keeps the dropdown open for an option without a value. Fails when Enter does not activate the item.
6. `ngsel-153` **should move focus to the element after the select when Tab is pressed** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "moves focus to the element after the select when Tab is pressed".
7. `ngsel-154` **should move focus to the element before the select when Shift+Tab is pressed** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "closes and returns focus to the trigger on Shift+Tab".
   Recorded difference: Shift+Tab closes the popup and focuses the trigger, as in Base UI (`packages/react/src/select/filter-root/useSelectFilterKeyDown.ts:59-66`); ng-primitives moves focus to the element before the select. Fails when Shift+Tab leaves the popup open.
8. `ngsel-155` **should leave Home and End to the browser so the caret can move** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "jumps to the ends of the list with Home and End only while the input is empty".
   Recorded difference: Home and End jump to the ends of the list while the input is empty and an option is highlighted, and move the caret otherwise, as in Base UI (`packages/react/src/filter-dropdown/utils/getFilterKeyAction.ts:77-81`); ng-primitives always leaves them to the browser. Fails when End does not move the highlight from an empty input.
9. `ngsel-156` **should close the dropdown and return focus to the trigger when Escape is pressed** (browser; covered)
   `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "closes the dropdown and returns focus to the trigger when Escape is pressed".
10. `ngsel-157` **should move the active option onto a rendered option when filtering removes the active one** (browser; covered)
    `libs/brain/select-next/src/lib/brn-select-filter-keys.spec.ts`: "never points aria-activedescendant at a removed option when filtering removes the active one".
    Recorded difference: a query change clears the highlight, as in Base UI (`packages/react/src/filter-dropdown/root/FilterDropdownRoot.tsx:109-113`), so `aria-activedescendant` is removed, never left on a hidden option; ng-primitives moves it onto a rendered option. Fails when the highlight survives the query change.

11. `ngsel-158` **should expose container on the injected state so it can be set programmatically** (browser; gap)
    The rewrite has the container input (`brnSelectPortalContainer`), not a settable injected state; not ported yet.
12. `ngsel-159` **should render dropdown into updated container when [ngpSelectDropdownContainer] changes between opens** (browser; covered)
    rewrite brn-select-rendered-inside.spec.ts: "renders the popup into the updated container when it changes between opens".

## select-signal-forms.test.ts

1. `ngsel-160` **reflects the initial field value** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "reflects the initial field value".
2. `ngsel-161` **updates the model on user selection and the DOM on a model change** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "updates the model on user selection and the DOM on a model change".
3. `ngsel-162` **reflects the disabled state from the field** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "reflects the disabled state from the field".
4. `ngsel-163` **supports multiple selection bound to a string[] field** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "supports multiple selection bound to a string[] field".
5. `ngsel-164` **marks the field as touched on blur** (browser; covered)
   rewrite brn-select-touched.spec.ts: "marks the field as touched on blur". Untouched while the popup is open, touched once an outside press closes it.
6. `ngsel-165` **reports validation errors from the field** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "reports validation errors from the field".

# ng-primitives listbox tests

ng-primitives' listbox is a focusable list on its own. Where a test is about the list, it is a trace of our select's list; where it needs the list to take focus by itself, it is a missing feature.

## listbox-component.test.ts

1. `nglb-1` **renders with role="listbox" and options with role="option"** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "sets role="listbox" on the popup and role="option" on each option".
2. `nglb-2` **forwards aria-label onto the listbox element** (browser; missing feature)
   No standalone listbox: the list of a select is reached only through its trigger and never takes focus.
3. `nglb-3` **renders with initial unselected state** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should initialise with an id and nothing selected". Fails when the list has no id, and when every option is selected.
4. `nglb-4` **selects an option on click** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should select option on click".
5. `nglb-5` **moves selection when a different option is clicked (single mode)** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should replace the selection when a different option is clicked".
6. `nglb-6` **accumulates selection in multiple mode** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should accumulate selected values and stay open".
7. `nglb-7` **does not select a disabled option on click** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should not select disabled options on click".

## listbox-forms.test.ts

1. `nglb-8` **renders with [(ngModel)] and reflects the initial value** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "binds with [(ngModel)] two-way".
2. `nglb-9` **updates the form control on click** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "updates form control on user selection and DOM on setValue".
3. `nglb-10` **accumulates the form control value on click in multiple mode** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "supports multiple selection bound to a FormControl<string[]>".
4. `nglb-11` **reflects the initial form control value** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "reflects initial form control value".
5. `nglb-12` **reflects the DOM when the form control value is set** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "updates form control on user selection and DOM on setValue".
6. `nglb-13` **clears the selection and does not throw when the form control is reset** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "updates form control on user selection and DOM on setValue".
7. `nglb-14` **reflects the disabled state from the form control** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "reflects disabled state from the form control".
8. `nglb-15` **does not allow selection while the form control is disabled** (browser; covered)
   rewrite brn-select-ng-primitives-forms.spec.ts: "reflects disabled state from the form control".
9. `nglb-16` **marks the control as touched on focusout** (browser; covered)
   rewrite brn-select-ported-gaps.spec.ts: "marks the control as touched when the focus leaves the list". With Tab, and not with a sent `focusout`.
10. `nglb-17` **does not loop writeValue back through onChange (regression)** (browser; covered)
    rewrite brn-select-ng-primitives-forms.spec.ts: "does not loop writeValue back through onChange (regression)".

## listbox-primitive.test.ts

### roles & attributes

1. `nglb-18` **should initialise correctly** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should initialise with an id and nothing selected". Fails when the list has no id, and when every option is selected.
2. `nglb-19` **should set role="listbox" on the container** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "sets role="listbox" on the popup and role="option" on each option".
3. `nglb-20` **should set role="option" on each option** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "sets role="listbox" on the popup and role="option" on each option".
4. `nglb-21` **should set tabindex="0" when not disabled** (browser; missing feature)
   No standalone listbox: the list of a select is reached only through its trigger and never takes focus.
5. `nglb-22` **should set tabindex="-1" when disabled** (browser; missing feature)
   No standalone listbox: the list of a select is reached only through its trigger and never takes focus.
6. `nglb-23` **should set aria-disabled when disabled** (browser; missing feature)
   No standalone listbox: the list of a select is reached only through its trigger and never takes focus.
7. `nglb-24` **should set aria-multiselectable when mode is multiple** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should set aria-multiselectable when multiple". Fails without the attribute.
8. `nglb-25` **should set aria-multiselectable to false in single mode** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "leaves aria-multiselectable out in single mode, where ng-primitives writes false". Recorded difference: as in Base UI (`packages/react/src/select/popup/SelectPopup.tsx:438`). Fails when it is always set.
9. `nglb-26` **should assign a unique id to the listbox** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should initialise with an id and nothing selected". Fails when the list has no id, and when every option is selected.

### keyboard navigation

1. `nglb-27` **should set aria-activedescendant to the active option** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "moves DOM focus to the active option, where ng-primitives sets aria-activedescendant". Recorded difference: DOM focus is on the active option, as in Base UI (`packages/react/src/select/item/SelectItem.test.tsx:243`), where ng-primitives keeps it on the select or its list. Fails with an `aria-activedescendant`.
2. `nglb-28` **should navigate options with ArrowDown** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should navigate options with ArrowDown".
3. `nglb-29` **should navigate options with ArrowUp** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should navigate options with ArrowUp".
4. `nglb-30` **should navigate to first option with Home key** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should navigate to first option with Home key".
5. `nglb-31` **should navigate to last option with End key** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should navigate to last option with End key".
6. `nglb-32` **should prevent default on arrow keys to stop the page scrolling** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should prevent default on arrow keys to stop the page scrolling".
7. `nglb-33` **should move the active option using typeahead** (browser; covered)
   rewrite brn-select-1x-keyboard.spec.ts: "moves visual focus by letter type-ahead without committing".
8. `nglb-34` **should cycle through matches when a typeahead character is repeated** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should cycle through matches when a typeahead character is repeated".
9. `nglb-35` **should keep the active option when no option matches the typed character** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should keep the active option when no option matches the typed character".
10. `nglb-36` **should skip disabled options during typeahead** (browser; covered)
    rewrite brn-select-ng-listbox.spec.ts: "should skip disabled options during typeahead".
11. `nglb-37` **should not wrap past the last option with ArrowDown** (browser; covered)
    rewrite brn-select-ng-listbox.spec.ts: "should not wrap past the last option with ArrowDown".
12. `nglb-38` **should not wrap before the first option with ArrowUp** (browser; covered)
    rewrite brn-select-ng-listbox.spec.ts: "should not wrap before the first option with ArrowUp".
13. `nglb-39` **should make the selected option the active descendant on init** (browser; covered)
    rewrite brn-select-ng-listbox.spec.ts: "should make the selected option the active one when the popup opens".

### single selection

1. `nglb-40` **should select option on Enter key** (browser; covered)
   rewrite brn-select-1x-keyboard.spec.ts: "commits the active value and closes on Enter".
2. `nglb-41` **should select option on Space key** (browser; covered)
   rewrite brn-select-1x-keyboard.spec.ts: "commits the active value and closes on Space".
3. `nglb-42` **should select option on click** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should select option on click".
4. `nglb-43` **should replace the selection when a different option is clicked** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should replace the selection when a different option is clicked".
5. `nglb-44` **should reflect data-selected from the value input** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should reflect the value input on the options". It reads `aria-selected` and `data-selected`. Fails when the options do not follow the value.
6. `nglb-45` **should set aria-selected on every option and move it with the selection** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should set aria-selected on every option and move it with the selection".
7. `nglb-46` **should move aria-selected with a selection made from the keyboard** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should move aria-selected with a selection made from the keyboard".

### multiple selection

1. `nglb-47` **should accumulate selected values** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should accumulate selected values and stay open".
2. `nglb-48` **should deselect an already-selected value on click** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should deselect an already-selected value on click".
3. `nglb-49` **should set aria-selected on every option as options are selected and deselected** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should set aria-selected on every option as options are selected and deselected".
4. `nglb-50` **should set aria-selected from a two-way bound value and keep both in step** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should set aria-selected from a two-way bound value and keep both in step".

### disabled options

1. `nglb-51` **should set data-disabled on disabled options** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should set data-disabled and aria-disabled on disabled options".
2. `nglb-52` **should set aria-disabled on disabled options** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should set data-disabled and aria-disabled on disabled options".
3. `nglb-53` **should not select disabled options on click** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should not select disabled options on click".
4. `nglb-54` **should set aria-selected on a disabled option selected by the default value** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should set aria-selected on a disabled option selected by the default value".
5. `nglb-55` **should skip disabled options during keyboard navigation** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "stops on a disabled option with the arrow keys, where ng-primitives skips it". Recorded difference: Base UI stops on it too (`packages/react/src/select/item/SelectItem.test.tsx:220`). Fails when the arrow keys skip it.
6. `nglb-56` **should not activate a disabled option on mouseenter** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "highlights a disabled option under the pointer, where ng-primitives does not". Recorded difference: Base UI highlights it too (`packages/react/src/select/root/SelectRoot.tsx:382`, no disabled indices). Fails when the pointer skips it.

### disabled listbox

1. `nglb-57` **should not select an option on click when the listbox is disabled** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should not select an option on click when the select is disabled".
2. `nglb-58` **should not select an option via keyboard when the listbox is disabled** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should not select an option via keyboard when the select is disabled".
3. `nglb-59` **cascades data-disabled onto options when the listbox is disabled** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "cascades data-disabled onto options when the select is disabled".

### sections and headers

1. `nglb-60` **should set role="group" on sections** (browser; covered)
   rewrite brn-select-group.spec.ts: "should associate label with group".
2. `nglb-61` **should set role="presentation" on headers** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "hides the group label from the list, where ng-primitives gives it role="presentation"". Recorded difference: as in Base UI (`packages/react/src/select/group-label/SelectGroupLabel.tsx:26`), the label is `aria-hidden` and names its group. Fails with the role.
3. `nglb-62` **should link section aria-labelledby to header id** (browser; covered)
   rewrite brn-select-group.spec.ts: "should associate label with group".

### dynamic options

1. `nglb-63` **should preserve the active option when items are appended** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should preserve the active option when items are appended". Fails when a changed list drops the highlight.
2. `nglb-64` **should navigate in DOM order after options are filtered out and re-created** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "goes back to the first option when options are re-created right after opening, where ng-primitives keeps the active one". Recorded difference: until the user moves the highlight, it follows the opening rule, so it is the first option of whatever the list holds. Base UI keeps the highlight as an index (`packages/react/src/select/root/SelectRoot.tsx:247`), which is the first option too (read, not run). After a move it stays on its option ("should navigate in DOM order after options around the active one are re-created"). Fails when a changed list ignores the opening rule.
3. `nglb-65` **should move to the first rendered option with Home after options are re-created** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should move to the first rendered option with Home after options are re-created". Fails when new options go to the end of the list.
4. `nglb-66` **should keep the active option when an earlier option is removed** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should keep the active option when an earlier option is removed". Fails when a changed list drops the highlight.
5. `nglb-67` **should keep the active option when options change while the listbox is disabled** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should keep the active option when options change while the select is disabled". Fails when a changed list drops the highlight.

### mouse activation

1. `nglb-68` **should activate option on mouseenter** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should activate option on pointer enter".

### keyboard focus ring

1. `nglb-69` **should set data-focus-visible on the option the keyboard makes active** (browser; covered)
   rewrite brn-select-focus-visible.ngp.spec.ts: "should set data-focus-visible on the option the keyboard makes active". The list never holds focus alone, so the mark goes when the select closes.
2. `nglb-70` **should not set data-focus-visible again when the listbox is focused again** (browser; missing feature)
   No standalone listbox: the list of a select is reached only through its trigger and never takes focus.
3. `nglb-71` **should clear data-focus-visible when the pointer makes another option active** (browser; covered)
   rewrite brn-select-focus-visible.ngp.spec.ts: "should clear data-focus-visible when the pointer makes another option active".
4. `nglb-72` **should set data-focus-visible again on a keyboard move after the pointer** (browser; covered)
   rewrite brn-select-focus-visible.ngp.spec.ts: "should set data-focus-visible again on a keyboard move after the pointer".

### compareWith

1. `nglb-73` **should use the compareWith function to determine the selected option** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should use the comparison function to determine the selected option".
2. `nglb-74` **should move aria-selected when the parent writes a new value** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should move aria-selected when the parent writes a new value".

### controlled mode

1. `nglb-75` **should reflect a controlled value binding** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should move aria-selected when the parent writes a new value".
2. `nglb-76` **should update the DOM when a controlled value changes via two-way binding on click** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "should update the DOM when a controlled value changes via two-way binding on click".
3. `nglb-77` **should emit valueChange on click but not update the DOM when the parent does not update the binding** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should emit valueChange on click but keep the bound value when the parent does not take it". It uses a multiple select; brn-select-1x-value.spec.ts has the single one. Fails when the options do not follow the value.

### defaultValue (uncontrolled)

1. `nglb-78` **should select the default value on init** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should select the default value on init and let a click override it". Fails when the options do not follow the value.
2. `nglb-79` **should let a click override the default value (uncontrolled)** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should select the default value on init and let a click override it". It uses a multiple select; brn-select-1x-value.spec.ts has the single one. Fails when the options do not follow the value.
3. `nglb-80` **should prefer a controlled value over the default value when both are provided** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "should prefer a controlled value over the default value". Fails when the options do not follow the value.

## listbox-section.test.ts

1. `nglb-81` **should have role="group"** (browser; covered)
   rewrite brn-select-group.spec.ts: "should associate label with group".
2. `nglb-82` **should set aria-labelledby from header** (browser; covered)
   rewrite brn-select-group.spec.ts: "should associate label with group".
3. `nglb-83` **should not have aria-labelledby when no header is present** (browser; covered)
   rewrite brn-select-group.spec.ts: "should not have aria-labelledby when no label is present".
4. `nglb-84` **should render header with role="presentation"** (browser; covered)
   rewrite brn-select-listbox.ngp.spec.ts: "hides the group label from the list, where ng-primitives gives it role="presentation"". Recorded difference: as in Base UI (`packages/react/src/select/group-label/SelectGroupLabel.tsx:26`), the label is `aria-hidden` and names its group. Fails with the role.
5. `nglb-85` **should remove aria-labelledby when the header is removed** (browser; covered)
   rewrite brn-select-group.spec.ts: "removes the group aria-labelledby attribute when unmounted".

## listbox-signal-forms.test.ts

1. `nglb-86` **reflects the initial field value** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "reflects the initial field value".
2. `nglb-87` **updates the model on click** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "updates the model on user selection and the DOM on a model change".
3. `nglb-88` **accumulates the model value on click in multiple mode** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "supports multiple selection bound to a string[] field".
4. `nglb-89` **reflects the DOM when the model value is set** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "updates the model on user selection and the DOM on a model change".
5. `nglb-90` **clears the selection when the model is emptied** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "updates the model on user selection and the DOM on a model change".
6. `nglb-91` **reflects the disabled state from the field** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "reflects the disabled state from the field".
7. `nglb-92` **does not allow selection while the field is disabled** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "reflects the disabled state from the field".
8. `nglb-93` **marks the field as touched on focusout** (browser; missing feature)
   No standalone listbox: the list of a select is reached only through its trigger and never takes focus.
9. `nglb-94` **reports validation errors from the field** (browser; covered)
   rewrite brn-select-ng-primitives-signal-forms.spec.ts: "reports validation errors from the field".

## listbox-trigger.test.ts

1. `nglb-95` **opens the popover on ArrowDown** (browser; covered)
   rewrite brn-select-1x-keyboard.spec.ts: "opens on ArrowDown".
2. `nglb-96` **opens the popover on ArrowUp** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "opens the popup on ArrowUp, on the last option".
3. `nglb-97` **does not open the popover on other keys** (browser; not applicable)
   Not applicable: ng-primitives' generic listbox trigger leaves Enter to the popover trigger; a select opens on Enter, as in Base UI.
4. `nglb-98` **closes the popover when an option is selected in single mode** (browser; covered)
   rewrite brn-select-ng-listbox-state.spec.ts: "closes the popup when an option is selected in single mode".
5. `nglb-99` **keeps the popover open on a single selection when closeOnSelect is false** (browser; missing feature)
   No `closeOnSelect` on the single select: it always closes on a selection.
6. `nglb-100` **keeps the popover open when an option is selected in multiple mode** (browser; covered)
   rewrite brn-select-ng-listbox.spec.ts: "should accumulate selected values and stay open".

# Our own Angular cases

## Angular forms, signals and the trigger

1. `selng-1` **writes a value from the form control to the trigger** (browser; covered)
   rewrite brn-select-ported-gaps.spec.ts: "writes a value from the form control to the trigger".
2. `selng-2` **reports a selection to the form control** (browser; covered)
   e2e: "should not be able to select a disabled option". The story prints the value of the form control.
3. `selng-3` **takes the disabled state from its input or from the form control, also while open** (browser; covered)
   brain: "ignores option clicks after disabling through its %s". The form control case calls `setDisabledState`, as Angular forms do.
4. `selng-4` **marks the form control touched when the content closes** (browser; covered)
   e2e: "should have form validation classes and reflect control status".
5. `selng-5` **reflects the state of the form control in data attributes and aria-invalid** (browser; covered)
   e2e: "should have form validation classes and reflect control status". e2e: "should have form validation classes and reflect control status with label". e2e: "should have form validation classes and reflect control status when assigned with initial value". e2e: "should have form validation classes and reflect control status (2)".
6. `selng-6` **announces aria-invalid once the error state matcher reports the error** (browser; covered)
   helm aria-invalid: "is not announced while the error state matcher does not report the error". helm aria-invalid: "is announced once the error state matcher reports the error".
7. `selng-7` **lets the consumer set aria-invalid, and an explicit false wins over the error state matcher** (browser; covered)
   helm aria-invalid: "can be set by the consumer". helm aria-invalid: "keeps an explicit false from the consumer over the error state matcher".
8. `selng-8` **adds the description and error ids of its field to aria-describedby** (browser; covered)
   helm form: "assigns description/error ids to the trigger".
9. `selng-9` **shows the placeholder for an empty string from a signal form** (browser; covered)
   helm placeholder: "shows the placeholder when the signal form value is an empty string".
10. `selng-10` **focuses the trigger when it is clicked, so the keys reach it** (browser; covered)
    trigger: "focuses itself when clicked, so keyboard navigation reaches it".
11. `selng-11` **keeps DOM focus on the trigger while the keys move the active option** (browser; covered)
    helm keyboard: "keeps focus on the trigger while navigating (aria-activedescendant model)".
12. `selng-12` **omits aria-controls while collapsed** (browser; covered)
    helm keyboard: "omits aria-controls while collapsed".
13. `selng-13` **prevents the default of mousedown on an option, so focus stays on the trigger** (browser; covered)
    helm keyboard: "prevents the default of mousedown on an option".
14. `selng-14` **commits with Enter while a type-ahead search runs** (browser; covered)
    helm keyboard: "commits on Enter while type-ahead is active".
15. `selng-15` **toggles the active option with Space or Enter and stays open when multiple** (browser; covered)
    helm keyboard: "toggles the active value on Space without closing when multiple". e2e manual: "should toggle an item on keypress".
16. `selng-16` **closes without toggling on Tab when multiple** (browser; covered)
    helm keyboard: "closes without toggling on Tab when multiple".
17. `selng-17` **does not toggle a disabled active option on Enter when multiple** (browser; covered)
    helm keyboard: "does not toggle a disabled active option on Enter when multiple".
18. `selng-18` **selects an option whose value is falsy with the keyboard** (browser; covered)
    e2e: "should select an option with a falsy value on enter keypress".
19. `selng-19` **names the trigger from its label in the single and the multiple select** (browser; covered)
    e2e name: "is named by the visually hidden label of the default story". e2e name: "is named in the multiple select".
20. `selng-20` **shows each scroll arrow only while the content can scroll that way** (browser; covered)
    e2e manual: "should be scrollable".
21. `selng-21` **renders on the server without touching the DOM** (server; gap)
    Reading: the item scrolls itself into view only in a browser (`isPlatformBrowser`).
22. `selng-22` **closes and opens a non-modal select on a click on its label** (browser; covered)
    rewrite brn-select-label-press.spec.ts: "closes and opens a non-modal select again". Base UI has no test for it, but its code does the same: the press on the label closes the popup (`packages/react/src/utils/popups/interactions/useDismiss.ts:746`), then the click the browser passes on opens it (`packages/react/src/utils/popups/interactions/useClick.ts:192`). Fails when that click is ignored.

## 1.x

Every 1.x test of the select, once, under its spec file, with its title word for word. The select is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/select/src/lib/brn-select-trigger.spec.ts

1. `old-sel-1` **focuses itself when clicked, so keyboard navigation reaches it** (browser; breaking select-1x:focus-model)
   A click on the trigger opens the popup and focus moves into it (owner decision, proposal 11); keyboard navigation happens in the popup, and focus returns to the trigger on close.

### libs/brain/select/src/lib/brn-select.spec.ts

1. `old-sel-2` **ignores option clicks after disabling through its %s** (browser)
   A family (`each`): one line for every case.

<!-- prettier-ignore -->
### libs/helm/select/src/lib/__tests__/hlm-select-aria-invalid.spec.ts

1. `old-sel-3` **is not announced while the error state matcher does not report the error** (browser)
2. `old-sel-4` **is announced once the error state matcher reports the error** (browser)
3. `old-sel-5` **can be set by the consumer** (browser)
4. `old-sel-6` **keeps an explicit false from the consumer over the error state matcher** (browser)

<!-- prettier-ignore -->
### libs/helm/select/src/lib/__tests__/hlm-select-form.spec.ts

1. `old-sel-7` **assigns description/error ids to the trigger** (browser)

<!-- prettier-ignore -->
### libs/helm/select/src/lib/__tests__/hlm-select-keyboard.spec.ts

1. `old-sel-8` **opens on ArrowDown** (browser)
2. `old-sel-9` **links the trigger to the listbox via aria-controls while expanded** (browser)
3. `old-sel-10` **omits aria-controls while collapsed** (browser)
4. `old-sel-11` **commits the active value and closes on Enter** (browser)
5. `old-sel-12` **commits the active value and closes on Space** (browser)
6. `old-sel-13` **extends type-ahead with Space so "In P" highlights In Prüfung** (browser)
7. `old-sel-14` **commits on Enter while type-ahead is active** (browser)
8. `old-sel-15` **moves visual focus by letter type-ahead without committing** (browser)
9. `old-sel-16` **does not toggle when Space extends type-ahead in a multiple select** (browser)
10. `old-sel-17` **closes without committing on Tab** (browser)
11. `old-sel-18` **closes on Escape without committing** (browser)
12. `old-sel-19` **keeps focus on the trigger while navigating (aria-activedescendant model)** (browser; breaking select-1x:focus-model)
    The highlighted option takes DOM focus and the trigger has no aria-activedescendant (owner decision, proposal 11).
13. `old-sel-20` **toggles the active value on Space without closing when multiple** (browser)
14. `old-sel-21` **closes without toggling on Tab when multiple** (browser)
15. `old-sel-22` **does not commit a disabled active option on Enter** (browser)
16. `old-sel-23` **does not toggle a disabled active option on Enter when multiple** (browser)
17. `old-sel-24` **prevents the default of mousedown on an option** (browser; breaking select-1x:focus-model)
    Options take focus, so their mousedown is not prevented to keep focus on the trigger (owner decision, proposal 11).

<!-- prettier-ignore -->
### libs/helm/select/src/lib/__tests__/hlm-select-placeholder.spec.ts

1. `old-sel-25` **shows the placeholder when the signal form value is an empty string** (browser)
2. `old-sel-26` **hides the placeholder once a value is selected** (browser)

### apps/ui-e2e/src/select/select-name.spec.ts

1. `old-sel-27` **is named by the label that targets it in a form** (browser)
2. `old-sel-28` **is named by the label of the field it sits in** (browser)
3. `old-sel-29` **is named by the visually hidden label of the default story** (browser)
4. `old-sel-30` **is named in the multiple select** (browser)

### apps/ui-e2e/src/select/select.manual.spec.ts

1. `old-sel-31` **click on trigger should open and close it content** (browser)
2. `old-sel-32` **click outside should close the content** (browser)
3. `old-sel-33` **second click on trigger should close the content** (browser)
4. `old-sel-34` **should close after selecting an option in single mode** (browser)
5. `old-sel-35` **should stay open after selecting an option in multi mode** (browser)
6. `old-sel-36` **should stay open after selecting an option in multi mode (2)** (browser)
7. `old-sel-37` **should toggle an item on keypress** (browser)
8. `old-sel-38` **should not open if disabled** (browser)
9. `old-sel-39` **should be scrollable** (browser)
   ported: libs/helm/select-next/src/lib/hlm-select-scroll.spec.ts "should be scrollable": up arrow hidden at the top, both in the middle, down hidden at the end, both after scrolling back. Fails with the arrows forced visible.

### apps/ui-e2e/src/select/select.spec.ts

1. `old-sel-40` **should not be able to select a disabled option** (browser)
2. `old-sel-41` **should have form validation classes and reflect control status** (browser)
   ported: libs/brain/select-next/src/lib/brn-select-1x-form.spec.ts "should have form validation classes and reflect control status", with the 2.0 values: data-touched and data-dirty are present (''), as row select-1x:data-attribute-presence says. Fails with data-touched="true".
3. `old-sel-42` **should have initial value set correctly when options are provided in a for loop** (browser; breaking select-1x:touched-on-blur)
   Opening and closing with the trigger leaves the control untouched while focus stays on the trigger; the rest of the flow is old-sel-41 (select-1x:data-attribute-presence).
4. `old-sel-43` **should have form validation classes and reflect control status with label** (browser; breaking select-1x:touched-on-blur)
   The same flow as old-sel-42 with a label; see old-sel-41 for the attribute values.
5. `old-sel-44` **should have form validation classes and reflect control status when assigned with initial value** (browser; breaking select-1x:touched-on-blur)
   The same flow as old-sel-42 with an initial value; see old-sel-41 for the attribute values.
6. `old-sel-45` **should have form validation classes and reflect control status (2)** (browser; breaking select-1x:touched-on-blur)
   The same flow as old-sel-42 without a validator; see old-sel-41 for the attribute values.
7. `old-sel-46` **should select an option with a falsy value on enter keypress** (browser)
