# Autocomplete traces

Sources, each test listed once:

- Base UI `packages/react/src/autocomplete`, commit 37df60d (v1.10.0). Ids `ac-<n>`. Base UI builds the autocomplete on its combobox, so the combobox behaviour it shares sits in `libs/brain/combobox/parity/combobox-traces.md`; these are the tests of the autocomplete parts.
- ng-primitives has no autocomplete, so no ids come from it.
- Our own Angular cases: ids `acng-<n>`.
- 1.x tests of the autocomplete, commit 1018df53. Ids `old-ac-<n>`, in the last part.

The autocomplete (`libs/brain/autocomplete`) is the older primitive: `BrnAutocomplete` sits on `BrnPopover` from `libs/brain/popover` (the CDK overlay), and the CDK `ActiveDescendantKeyManager` moves the active option. DOM focus stays on the input. The input holds the query (`search`); the consumer filters the items. A selection sets `value` and closes the content. `brnAutocompleteSearch` puts the input inside the content. It is not on the new popover engine, so no trace here is `shared` with `libs/brain/popover-next`.

Each note holds the layer and one status:

- **covered**: a spartan test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it. A line after it says how ours differs, where it does.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable**: the behaviour cannot exist here, or spartan deliberately does not offer it. The reason follows.
- **react-only**: the test is about React itself.

Layers: **browser** (real DOM) for every trace except one **server** trace.

Spec files: `brain` is `libs/brain/autocomplete/src/lib/brn-autocomplete.spec.ts`; `helm form`, `helm accessibility` and `helm aria-invalid` are `hlm-autocomplete-form.spec.ts`, `hlm-autocomplete-accessibility.spec.ts` and `hlm-autocomplete-aria-invalid.spec.ts` in `libs/helm/autocomplete/src/lib/__tests__`; `e2e` is `apps/ui-e2e/src/autocomplete/autocomplete.spec.ts` and `e2e manual` is `autocomplete.manual.spec.ts` next to it.

A family (`describe.for`, `it.each`) is one line. "Reading" means I read our code and ran no test.

# Base UI autocomplete tests

## AutocompleteItem.test.tsx

### prop: onClick

1. `ac-1` **calls onClick when clicked with a pointer** (browser; gap)
   Ours binds `(click)` on the item.
2. `ac-2` **calls onClick when selected with Enter key (via root interaction)** (browser; gap)
   Ours binds `(click)` on the item.

3. `ac-3` **does not expose data-selected when reopening after a value is chosen** (browser; gap)
   Ours sets `aria-selected` on the active item only; there is no `data-selected`.

## AutocompleteRoot.test.tsx

1. `ac-4` **exposes the orientation attribute rendered by Separator** (browser; gap)

### manual unmount lifecycle

1. `ac-5` **automatically unmounts with an actions ref and completes closing once** (browser; missing feature)
   No `actionsRef` and no manual unmount.
2. `ac-6` **keeps the popup mounted until the unmount action completes closing** (browser; missing feature)
   No `actionsRef` and no manual unmount.
3. `ac-7` **clears the opt-out when a controlled reopen interrupts a pending unmount** (browser; missing feature)
   No `actionsRef` and no manual unmount.
4. `ac-8` **ignores an opt-out on a canceled close** (browser; missing feature)
   No `actionsRef` and no manual unmount.
5. `ac-9` **keeps the opt-out when a controlled close is applied in a transition** (react-only: React transitions)
6. `ac-10` **closes through the `close` action so `onOpenChange` can opt out** (browser; missing feature)
   No `actionsRef` and no manual unmount.
7. `ac-11` **ignores `unmount` while the popup is open** (browser; missing feature)
   No `actionsRef` and no manual unmount.
8. `ac-12` **unmounts when `close` and `unmount` are called in one batch** (browser; missing feature)
   No `actionsRef` and no manual unmount.
9. `ac-13` **still unmounts on a later close after `unmount` was called while open** (browser; missing feature)
   No `actionsRef` and no manual unmount.
10. `ac-14` **still unmounts on a later close after `unmount` and a reopen in one batch** (browser; missing feature)
    No `actionsRef` and no manual unmount.
11. `ac-15` **does not call `onOpenChange` when the `close` action is called while closed** (browser; missing feature)
    No `actionsRef` and no manual unmount.
12. `ac-16` **completes closing once when `unmount` is called twice in one batch** (browser; missing feature)
    No `actionsRef` and no manual unmount.

### keyboard interactions

1. `ac-17` **closes popup on Tab after selecting with Enter and typing again** (browser; gap)
2. `ac-18` **fills the input with the highlighted item on Space while the input is empty** (browser; missing feature)
   Reading: Space types a space; it never fills the input with the highlighted item.
3. `ac-108` **does not fill the input with the highlighted item on an Enter that commits IME text** (browser; gap)
   Reading: the input selects the active option on every Enter; nothing checks `isComposing` or keyCode 229. Missing test: brain, an Enter keydown with keyCode 229 while an option is active leaves the input and the value unchanged.

### input inside popup composition

1. `ac-19` **commits a keyboard selection, restores trigger focus, and preserves it on reopen** (browser; gap)
   Ours puts the input inside the content with `brnAutocompleteSearch`.
2. `ac-20` **preserves the typed value when the popup is dismissed with Escape** (browser; gap)
   Ours puts the input inside the content with `brnAutocompleteSearch`.

3. `ac-21` **should handle browser autofill** (browser; gap)
   Removed upstream in v1.10.0 (a887eb1).
4. `ac-22` **ignores hidden-input autofill when $name** (browser; missing feature)
   No `readOnly` input. Title changed upstream in v1.10.0 (a887eb1): the readOnly test became an `it.each` over readOnly and disabled.
5. `ac-23` **opens the list with the arrow keys but does not commit on item press when readOnly** (browser; missing feature)
   No `readOnly` input.
6. `ac-24` **does not fill the input with the highlighted item when readOnly** (browser; missing feature)
   No `readOnly` input.
7. `ac-25` **drops a pending inline completion when readOnly is turned on** (browser; missing feature)
   No `readOnly` input.
8. `ac-26` **exposes aria-autocomplete="none" when readOnly** (browser; missing feature)
   No `readOnly` input.
9. `ac-27` **ignores hidden-input autofill when disabled** (browser; missing feature)
   No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only. Removed upstream in v1.10.0 (a887eb1): folded into the `$name` family of `ac-22`.
10. `ac-28` **should pass autoComplete to the visible input** (browser; covered)
    helm accessibility: "exposes the active option and names the listbox". The test checks `autocomplete="postal-code"` on the input. Ours takes `autocomplete` on the input; it defaults to `off`.
11. `ac-29` **does not expose data-placeholder on Trigger or InputGroup** (browser; gap)
12. `ac-109` **applies hidden-input autofill to the popup input value** (browser; missing feature)
    No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.
13. `ac-110` **ignores hidden-input autofill when the visible input owns the form value** (browser; missing feature)
    No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.

### prop: onItemHighlighted

1. `ac-30` **passes native mouse and pointer events for pointer highlights** (browser; missing feature)
   No `onItemHighlighted` output.

### prop: autoHighlight

1. `ac-31` **calls onItemHighlighted when the popup auto highlights on open** (browser; missing feature)
   No `onItemHighlighted` output.
2. `ac-32` **highlights the first item when typing and keeps it during filtering** (browser; gap)
3. `ac-33` **does not highlight on open via click or when pressing arrow keys initially** (browser; gap)
4. `ac-34` **highlights the first item when opening via ArrowDown** (browser; gap)
   Reading: ours opens on ArrowDown and makes no option active until the next key.
5. `ac-35` **links aria-activedescendant to the highlighted item after filtering** (browser; gap)
6. `ac-36` **does not highlight first/last item when pressing ArrowDown/ArrowUp initially** (browser; gap)
7. `ac-37` **retains highlight when clearing the query with autoHighlight enabled** (browser; gap)
   Reading: ours empties the value and keeps no highlight when the query is cleared.
8. `ac-38` **highlights the first item immediately when behavior is "always"** (browser; missing feature)
   `autoHighlight` is a boolean: no `'always'` mode.
9. `ac-39` **keeps the latest pointer highlight on outside blur when behavior is "always"** (browser; missing feature)
   `autoHighlight` is a boolean: no `'always'` mode.

### prop: autoHighlight › asynchronous items

1. `ac-40` **highlights a candidate arriving after typing** (browser; gap)
2. `ac-41` **highlights asynchronous results while an inline input stays focused** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
3. `ac-42` **handles asynchronous results after an inline input blurs with autoHighlight=%s** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
4. `ac-43` **discards the request when the clear button clears the query** (browser; gap)
5. `ac-44` **discards the request when closing with keepMounted=%s** (browser; missing feature)
   No `keepMounted`: the content is destroyed when it closes.
6. `ac-45` **discards the request when a controlled popup closes** (browser; missing feature)
   No controlled open state.

### prop: keepHighlight

1. `ac-46` **keeps the current highlight when the pointer leaves the list** (browser; missing feature)
   No `keepHighlight` option.
2. `ac-47` **clears the highlight when the pointer leaves the list without keepHighlight** (browser; gap)
   Ours keeps the active option when the pointer leaves it.
3. `ac-48` **continues keyboard navigation from the kept highlight after pointer leave** (browser; missing feature)
   No `keepHighlight` option.

### prop: mode

1. `ac-49` **mode="%s": uses the locale when applying the default filter** (browser; missing feature)
   No `filter` input: the consumer filters the items.
2. `ac-50` **mode="list" (default): no inline overlay, consumer handles filtering** (browser; gap)
3. `ac-51` **mode="both": inline overlay + autocomplete handles filtering** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
4. `ac-52` **mode="both": hovering items should not change the inline overlay (preserve temporary value)** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
5. `ac-53` **mode="both": external controlled updates replace the temporary inline value** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
6. `ac-54` **mode="both": a completion queued after a pointer highlight does not replace an external controlled update** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
7. `ac-55` **mode="inline": static items with inline overlay** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
8. `ac-56` **mode="none": static items without inline overlay** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.

### scroll reset on input value change

1. `ac-57` **resets the list scroll position to the top when typing** (browser; gap)
   Reading: nothing resets the scroll of the list when the query changes.
2. `ac-58` **mode="both": inline navigation does not reset the scroll to the top** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.

### prop: filter

1. `ac-59` **mode="both": keeps filtering against the typed query during inline completion** (browser; missing feature)
   No `filter` input: the consumer filters the items.
2. `ac-60` **mode="inline": does not call a custom filter** (browser; missing feature)
   No `filter` input: the consumer filters the items.
3. `ac-61` **mode="%s": uses a custom filter instead of the locale-aware default** (browser; missing feature)
   No `filter` input: the consumer filters the items.
4. `ac-62` **mode="%s": does not apply default filtering when filter is null** (browser; missing feature)
   No `filter` input: the consumer filters the items.

### prop: value

1. `ac-63` **treats a controlled null value as an empty query** (browser; gap)
   Ours shows an empty input for a `null` value.
2. `ac-64` **delivers a burst of controlled input without exceeding the update depth (mode="$mode")** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.

### prop: submitOnItemClick

1. `ac-65` **prevents submit on Enter when an item is highlighted by default (false)** (browser; gap)
   Ours prevents the default of every Enter.
2. `ac-66` **when true, clicking with pointer submits the owning form** (browser; missing feature)
   No `submitOnItemClick` option.
3. `ac-67` **submits the form of the input when only the input is inside the form** (browser; missing feature)
   No `submitOnItemClick` option.
4. `ac-68` **submits its own form when an unscoped control in another form owns the validation ref** (browser; missing feature)
   No `submitOnItemClick` option.
5. `ac-69` **when true, pressing Enter in the Input submits the owning form when an item is highlighted** (browser; missing feature)
   No `submitOnItemClick` option.
6. `ac-70` **when true, clicking with pointer submits an associated external form when `form` is provided** (browser; missing feature)
   No `submitOnItemClick` option.
7. `ac-71` **focusing the listbox should keep the input focused and maintain functionality** (browser; gap)

### Form

1. `ac-72` **submits the typed input value when wrapped in Field.Root** (browser; missing feature)
   No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.
2. `ac-73` **submits the typed input value when name is provided on Autocomplete.Root** (browser; missing feature)
   No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.
3. `ac-74` **submits the popup input value through native FormData when rendering a field-aware input** (browser; missing feature)
   No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.
4. `ac-75` **submits the inline input value through native FormData** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
5. `ac-76` **server-renders only the inline input name for native FormData** (react-only: React server rendering and hydration)
6. `ac-77` **server-renders only the outside-popup input name for native FormData** (react-only: React server rendering and hydration)
7. `ac-78` **submits a default popup input value through native FormData before the popup opens** (browser; missing feature)
   No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.
8. `ac-79` **server-renders the default popup input value without a form name before hydration** (react-only: React server rendering and hydration)
9. `ac-80` **submits to an external form when `form` is provided** (browser; missing feature)
   No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.
10. `ac-81` **triggers native validation when required and empty** (browser; missing feature)
    No `required` input.
11. `ac-82` **clears external errors on change** (browser; not applicable)
    Not applicable: Base UI `Form` errors; in Angular the form control holds its errors.
12. `ac-83` **submits the input value directly (not selection value)** (browser; missing feature)
    No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.
13. `ac-84` **Enter submits when no item is highlighted** (browser; missing feature)
    Enter never submits a form: the input prevents the default of every Enter.
14. `ac-85` **pressing Enter in the Input submits the owning form when no item is highlighted** (browser; missing feature)
    Enter never submits a form: the input prevents the default of every Enter.
15. `ac-86` **pressing Enter in the List when it has focus submits the owning form** (browser; missing feature)
    Enter never submits a form: the input prevents the default of every Enter.

### object item stringification

1. `ac-87` **filters and displays using label for {label} objects** (browser; gap)
   Ours reads `label`, then `value`, from an object (`stringifyAsLabel`), or takes `itemToString`; the consumer filters.
2. `ac-88` **uses itemToStringValue when object lacks label** (browser; missing feature)
   No `name`, hidden input or native form submission: the value reaches a form through `ControlValueAccessor` only.
3. `ac-89` **filters and displays using value for {value} objects** (browser; gap)
   Ours reads `label`, then `value`, from an object (`stringifyAsLabel`), or takes `itemToString`; the consumer filters.

### Field

1. `ac-90` **sets `required` on the visible input** (browser; missing feature)
   No `required` input.
2. `ac-91` **[data-touched]** (browser; gap)
3. `ac-92` **[data-dirty]** (browser; gap)

### Field › [data-filled]

1. `ac-93` **adds [data-filled] attribute when input has content** (browser; missing feature)
   No `data-filled` attribute.
2. `ac-94` **adds [data-filled] attribute when already filled with defaultValue** (browser; missing feature)
   No `data-filled` attribute.

### Field

1. `ac-95` **[data-focused]** (browser; missing feature)
   No `data-focused` attribute.
2. `ac-96` **[data-invalid]** (browser; gap)
3. `ac-97` **[data-valid]** (browser; missing feature)
   No `data-valid` attribute.
4. `ac-98` **prop: validate** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
5. `ac-99` **prop: validationMode=onSubmit** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
6. `ac-100` **prop: validationMode=onChange** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
7. `ac-101` **prop: validationMode=onBlur** (browser; not applicable)
   Not applicable: Base UI Field validation (`validate`, `validationMode`); in Angular the form control runs its validators, and spartan only reflects its state.
8. `ac-102` **Field.Label** (browser; gap)
   Reading: `hlm-field` labels the input through `provideBrnLabelable`.
9. `ac-103` **Field.Description** (browser; gap)

### highlight when items change

1. `ac-111` **preserves the typed input when a hovered item moves in $mode mode (keepHighlight=$keepHighlight)** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
2. `ac-112` **updates the $mode keyboard completion when a moved item changes its label** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.
3. `ac-113` **accepts the first async result with $name** (browser; missing feature)
   `autoHighlight` is a boolean: no `'always'` mode. The family's other case (`autoHighlight` after typing) is behaviour ours has.
4. `ac-114` **resets a keyboard highlight when typing restarts autoHighlight under the same trimmed query** (browser; gap)
   Missing test: brain, with `autoHighlight`, a keystroke that keeps the trimmed query makes the first option active again, and reordered items keep the first option active.
5. `ac-115` **$name when refreshed results reorder the matches** (browser; missing feature)
   No `mode` input: ours never fills the input inline, and the consumer filters the items.

## AutocompleteValue.test.tsx

### prop: children

1. `ac-104` **renders current input value via function child** (browser; missing feature)
   No Value part: the input shows the query.
2. `ac-105` **renders function child with empty string when no value typed** (browser; missing feature)
   No Value part: the input shows the query.
3. `ac-106` **overrides the display when children is a static ReactNode** (browser; missing feature)
   No Value part: the input shows the query.
4. `ac-107` **renders complex ReactNode children** (browser; missing feature)
   No Value part: the input shows the query.

# Our own Angular cases

## Angular forms and the input

1. `acng-1` **writes a value from the form control to the input as its label** (browser; gap)
2. `acng-2` **reports a selection to the form control** (browser; gap)
3. `acng-3` **ignores option clicks once disabled while open, from its input or from the form control** (browser; covered)
   brain: "ignores option clicks after disabling through its %s".
4. `acng-4` **reflects the state of the form control in data attributes and aria-invalid** (browser; gap)
5. `acng-5` **announces aria-invalid once the error state matcher reports the error** (browser; covered)
   helm aria-invalid: "is not announced while the error state matcher does not report the error". helm aria-invalid: "is announced once the error state matcher reports the error".
6. `acng-6` **lets the consumer set aria-invalid, and an explicit false wins over the error state matcher** (browser; covered)
   helm aria-invalid: "can be set by the consumer". helm aria-invalid: "keeps an explicit false from the consumer over the error state matcher".
7. `acng-7` **adds the description and error ids of its field to aria-describedby** (browser; covered)
   helm form: "adds description and error ids to aria-describedby".
8. `acng-8` **names the active option with aria-activedescendant and names the listbox** (browser; covered)
   helm accessibility: "exposes the active option and names the listbox".
9. `acng-9` **names the active option in the search variant** (browser; covered)
   helm accessibility: "exposes the active option for the search variant".
10. `acng-10` **closes on Tab without committing the active option** (browser; covered)
    helm accessibility: "closes the listbox without committing the active option on Tab". e2e manual: "should close popup when tabbing out". e2e manual: "should not select the highlighted option on tab out".
11. `acng-11` **selects the active option on Enter** (browser; covered)
    e2e manual: "should select highlighted option on enter".
12. `acng-12` **does not commit a disabled active option on Enter** (browser; covered)
    helm accessibility: "does not commit a disabled active option on Enter".
13. `acng-13` **does not commit a disabled active option on Enter in the search variant** (browser; covered)
    helm accessibility: "does not commit a disabled active option on Enter for the search variant".
14. `acng-14` **shows the options as the user types** (browser; covered)
    e2e: "should show options when typing".
15. `acng-15` **clears the value on Escape while closed, and leaves Escape alone when there is nothing to clear** (browser; gap)
16. `acng-16` **selects an option on click and shows its label in the input** (browser; covered)
    e2e: "should select an option". e2e: "should work within a form".
17. `acng-17` **renders on the server without touching the DOM** (server; gap)
    Reading: the item scrolls itself into view only in a browser.

## 1.x

Every 1.x test of the autocomplete, once, under its spec file, with its title word for word. The autocomplete is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/autocomplete/src/lib/brn-autocomplete.spec.ts

1. `old-ac-1` **ignores option clicks after disabling through its %s** (browser)
   A family (`each`): one line for every case.

<!-- prettier-ignore -->
### libs/helm/autocomplete/src/lib/__tests__/hlm-autocomplete-accessibility.spec.ts

1. `old-ac-2` **exposes the active option and names the listbox** (browser)
2. `old-ac-3` **closes the listbox without committing the active option on Tab** (browser)
3. `old-ac-4` **exposes the active option for the search variant** (browser)
4. `old-ac-5` **does not commit a disabled active option on Enter** (browser)
5. `old-ac-6` **does not commit a disabled active option on Enter for the search variant** (browser)

<!-- prettier-ignore -->
### libs/helm/autocomplete/src/lib/__tests__/hlm-autocomplete-aria-invalid.spec.ts

1. `old-ac-7` **is not announced while the error state matcher does not report the error** (browser)
2. `old-ac-8` **is announced once the error state matcher reports the error** (browser)
3. `old-ac-9` **can be set by the consumer** (browser)
4. `old-ac-10` **keeps an explicit false from the consumer over the error state matcher** (browser)

<!-- prettier-ignore -->
### libs/helm/autocomplete/src/lib/__tests__/hlm-autocomplete-form.spec.ts

1. `old-ac-11` **adds description and error ids to aria-describedby** (browser)

### apps/ui-e2e/src/autocomplete/autocomplete.manual.spec.ts

1. `old-ac-12` **should close popup when tabbing out** (browser)
2. `old-ac-13` **should not select the highlighted option on tab out** (browser)
3. `old-ac-14` **should select highlighted option on enter** (browser)

### apps/ui-e2e/src/autocomplete/autocomplete.spec.ts

1. `old-ac-15` **should render autocomplete input** (browser)
2. `old-ac-16` **should show options when typing** (browser)
3. `old-ac-17` **should select an option** (browser)
4. `old-ac-18` **should pass accessibility checks** (browser)
5. `old-ac-19` **should pass accessibility checks when opened** (browser)
6. `old-ac-20` **should work within a form** (browser)
7. `old-ac-21` **should show loading state** (browser)
