# Input OTP traces

Sources, each test listed once:

- Base UI `packages/react/src/otp-field`, commit c89b313. Ids `otp-<n>`. Its `describeConformance` and `hiddenInputSizeTests` calls are one line each.
- ng-primitives `packages/ng-primitives/input-otp`, commit 9c4c57d. Ids `ngotp-<n>`.
- Our own Angular-specific traces: ids `ng-otp-<n>`, in the last part.
- shadcn third-party lib input-otp 1.5.0, commit cf81845 (github.com/guilhermerodz/input-otp). Ids `iotp-<n>`: its 20 Playwright tests in `apps/playground/src/tests`, run against the playground pages. It is the third-party reference of the Input OTP row, beside Base UI and ng-primitives.
- 1.x tests of the input OTP, commit 1018df53. Ids `old-otp-<n>`, in the last part.

## The 2.x input OTP

The rewrite is `libs/brain/input-otp-next` and `libs/helm/input-otp-next`, on the explicit-state architecture; the 1.x input OTP (`libs/brain/input-otp`, `libs/helm/input-otp`) is unchanged. `libs/brain/input-otp/parity/specs.json` adds the specs of both new libraries to this inventory.

Base UI has this primitive, as OTP Field, and decides names and behaviour. ng-primitives and the input-otp library that shadcn builds on lay one input over display-only slots; Base UI renders one native input per slot plus a hidden input for the name, native validation and autofill. The rewrite follows Base UI:

- `BrnInputOtpRoot` (`[brnInputOtpRoot]`, also as the `brn-input-otp` element) is the root, `role="group"`. Its value, `disabled`, `readonly`, `required`, `name`, `form` and the forms integration come from form-control-next; `length` (required), `validationType` (default `numeric`), `normalizeValue`, `inputMode`, `autoComplete`, `autoSubmit`, `mask`, `placeholder`, `autofocus` and `forceInvalid` are its own. Outputs: `valueChange` and `valueChangeDetails` (cancelable), `valueComplete`/`valueCompleteDetails` and `valueInvalid`/`valueInvalidDetails`. It marks itself with `data-complete`, `data-filled`, `data-focused`, `data-disabled`, `data-readonly`, `data-required`, the field state and, from ng-primitives, `data-hover` and `data-press`.
- `BrnInputOtpInput` (`input[brnInputOtpInput]`) is one slot. Its index is its DOM order (`data-slot-index`). Arrow keys, Home and End move between slots, focusing a slot selects its character, Backspace, Delete and paste edit from the focused slot, and an IME composition commits once. It marks itself with the root state plus `data-active` (focused), `data-caret` (focused and empty) and `data-placeholder`.
- `brn-input-otp-hidden-input` is the hidden input, rendered by `brn-input-otp` and `hlm-input-otp`.
- The helm `hlm-input-otp`, `hlm-input-otp-group`, `hlm-input-otp-slot` and `hlm-input-otp-separator` keep the shadcn classes. `hlm-input-otp-slot` is the shadcn slot box with a native input in it; the box carries `data-active="true"|"false"`, the input shows the native caret instead of shadcn's fake one.

The 1.x move is the migration `input-otp-1x`.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **missing feature**: upstream has an API or behaviour we do not have. The reason follows.
- **deliberate difference; not applicable**: ours does it differently on purpose, the reason and the upstream file and line follow. Out of the total.
- **not applicable** and **react-only**: the test is about React, or about a part the 2.x design does not have. The reason follows. Out of the total.
- **breaking**: a 1.x test whose behaviour changes on purpose, with its row in the 1.x migration.

Layers: `model` for the pure value functions (`src/lib/model/`), `server` for `*.server.spec.ts` (Angular's server platform), `browser` for everything else. Spec files are in `libs/brain/input-otp-next/src/lib` unless the note says `helm` (`libs/helm/input-otp-next/src/lib`). Tests port the upstream assertion: a React `fireEvent.change` is an `input` event, a `setProps` is a changed binding, and where a slot is an input, text content is read as its value.

# Base UI OTP field tests

## OTPFieldInput.android.test.tsx

1. `otp-1` **commits each change during an IME composition** (browser; covered)
   brn-input-otp.base-ui-input.spec.ts: "commits each change during an IME composition on Android".

## OTPFieldInput.test.tsx

1. `otp-2` **describeConformance in OTPFieldInput.test.tsx** (react-only: ref type and render prop)
2. `otp-3` **renders one textbox per slot** (browser; covered)
   brn-input-otp.base-ui-input.spec.ts: "renders one textbox per slot".
3. `otp-4` **moves focus with arrow keys** (browser; covered)
   brn-input-otp.base-ui-input-keyboard.spec.ts: "moves focus with arrow keys".
4. `otp-5` **moves focus with arrow keys in RTL** (browser; covered)
   brn-input-otp.base-ui-input-keyboard.spec.ts: "moves focus with arrow keys in RTL".
5. `otp-6` **redirects focus to the first empty slot when a later empty slot is focused** (browser; covered)
   brn-input-otp.base-ui-input.spec.ts: "redirects focus to the first empty slot when a later empty slot is focused".
6. `otp-7` **moves focus to the next slot after typing** (browser; covered)
   brn-input-otp.base-ui-input.spec.ts: "moves focus to the next slot after typing".
7. `otp-8` **selects the last slot after typing into it for the first time** (browser; covered)
   brn-input-otp.base-ui-input.spec.ts: "selects the last slot after typing into it for the first time".
8. `otp-9` **keeps focus in place when typing is canceled** (browser; covered)
   brn-input-otp.base-ui-input.spec.ts: "keeps focus in place when typing is canceled". A canceled `valueChangeDetails` stands for a canceled `onValueChange`.
9. `otp-10` **keeps the filled slot selected when typing an invalid character** (browser; covered)
   brn-input-otp.base-ui-input.spec.ts: "keeps the filled slot selected when typing an invalid character".
10. `otp-11` **commits an IME composition once on compositionend instead of per intermediate change** (browser; covered)
    brn-input-otp.base-ui-input.spec.ts: "commits an IME composition once on compositionend instead of per intermediate change".
11. `otp-12` **reports characters rejected from a committed IME composition** (browser; covered)
    brn-input-otp.base-ui-input.spec.ts: "reports characters rejected from a committed IME composition".
12. `otp-13` **ignores keyboard commands while a composition is buffered** (browser; covered)
    brn-input-otp.base-ui-input.spec.ts: "ignores keyboard commands while a composition is buffered".
13. `otp-14` **does not commit a composition that ends after the field becomes $prop** (browser; covered)
    brn-input-otp.base-ui-input.spec.ts: "does not commit a composition that ends after the field becomes %s". A family: one test per locked state.
14. `otp-15` **selects the slot value on mousedown** (browser; covered)
    brn-input-otp.base-ui-input.spec.ts: "selects the slot value on mousedown".
15. `otp-16` **allows a composed mousedown handler to prevent focus** (browser; covered)
    brn-input-otp.base-ui-input.spec.ts: "allows a consumer mousedown handler to prevent focus". A consumer `(mousedown)` runs before the root reads the press, as a composed React handler does.
16. `otp-17` **allows a composed focus handler to prevent internal focus state** (react-only: a React handler can preventDefault a focus event)
    React delivers onFocus from `focusin` and lets a composed handler mark it prevented, which Base UI reads. In the DOM `focus` and `focusin` are not cancelable, so `preventDefault()` there has no effect and an Angular consumer cannot ask for this. A consumer `(mousedown)` that prevents focus works (otp-16).
17. `otp-18` **allows a composed blur handler to preserve internal focus state** (react-only: a React handler can preventDefault a blur event)
    As otp-17 for `blur` and `focusout`, which are not cancelable in the DOM either.
18. `otp-19` **moves focus to the next slot when typing the same character into a filled slot** (browser; covered)
    brn-input-otp.base-ui-input.spec.ts: "moves focus to the next slot when typing the same character into a filled slot".
19. `otp-20` **moves focus to the field boundary with %s** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "moves focus to the field boundary with %s". A family: one line.
20. `otp-21` **stops propagation when ArrowDown moves focus to the empty end slot** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "stops propagation when ArrowDown moves focus to the empty end slot".
21. `otp-22` **keeps focus on the empty end slot with ArrowDown** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "keeps focus on the empty end slot with ArrowDown".
22. `otp-23` **keeps focus on the final slot with ArrowDown when the value is complete** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "keeps focus on the final slot with ArrowDown when the value is complete".
23. `otp-24` **does not reselect the final slot when typing the same character** (browser; covered)
    brn-input-otp.base-ui-input.spec.ts: "does not reselect the final slot when typing the same character".
24. `otp-25` **moves focus to the first slot with Home** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "moves focus to the first slot with Home".
25. `otp-26` **moves focus to the empty end slot with End** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "moves focus to the empty end slot with End".
26. `otp-27` **moves focus to the field boundaries with %s + arrow keys** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "moves focus to the field boundaries with %s + arrow keys". A family: one line.
27. `otp-28` **moves focus to the field boundaries with %s + arrow keys in RTL** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "moves focus to the field boundaries with %s + arrow keys in RTL". A family: one line.
28. `otp-29` **keeps arrow and home/end navigation working in readonly mode** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "keeps arrow and home/end navigation working in readonly mode".
29. `otp-30` **leaves vertical arrow navigation unhandled in disabled mode** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "leaves vertical arrow navigation unhandled in disabled mode".
30. `otp-31` **blocks Delete and Backspace from changing the value in readonly mode** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "blocks Delete and Backspace from changing the value in readonly mode".
31. `otp-32` **blocks paste from changing the value in readonly mode** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "blocks paste from changing the value in readonly mode".
32. `otp-33` **warns in development when clipboard text cannot be read during paste handling** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "warns in development when clipboard text cannot be read during paste handling". Our dev-mode warning has the same meaning in our wording.
33. `otp-34` **ignores a paste event when clipboard text is unavailable** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "ignores a paste event when clipboard text is unavailable".
34. `otp-35` **allows tabbing out of the field from the active slot** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "allows tabbing out of the field from the active slot".
35. `otp-36` **deletes the current character and moves focus to the previous slot on backspace** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "deletes the current character and moves focus to the previous slot on backspace".
36. `otp-37` **deletes the previous filled slot when backspacing on an empty non-first slot** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "deletes the previous filled slot when backspacing on an empty non-first slot".
37. `otp-38` **clears all slots with %s + Backspace** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "clears all slots with %s + Backspace". A family: one line.
38. `otp-39` **keeps focus in place when backspace is canceled** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "keeps focus in place when backspace is canceled".
39. `otp-40` **deletes the current character with Delete without moving focus** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "deletes the current character with Delete without moving focus".
40. `otp-41` **selects the previous slot value after backspacing into the first slot** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "selects the previous slot value after backspacing into the first slot".
41. `otp-42` **keeps focus in place when paste is canceled** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "keeps focus in place when paste is canceled".
42. `otp-43` **replaces values from the middle when pasting into a later slot** (browser; covered)
    brn-input-otp.base-ui-input-keyboard.spec.ts: "replaces values from the middle when pasting into a later slot".
43. `otp-44` **marks each input as complete when all slots are filled** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "marks each input as complete when all slots are filled".
44. `otp-45` **adds disabled and readonly state attributes to each slot** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "adds disabled and readonly state attributes to each slot".
45. `otp-46` **applies the Field label to every slot** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "applies the Field label to every slot". The field label is `BrnFieldLabel`.
46. `otp-47` **applies a native label to every slot** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "applies a native label to every slot".
47. `otp-48` **keeps the shared label on the first slot even if an aria-label is provided** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "keeps the shared label on the first slot even if an aria-label is provided".
48. `otp-49` **warns when aria-label is provided on the first slot without an associated label** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "warns when aria-label is provided on the first slot without an associated label". Our dev-mode warning has the same meaning in our wording.
49. `otp-50` **does not warn for a first-slot aria-label when a native label is associated** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "does not warn for a first-slot aria-label when a native label is associated".
50. `otp-51` **does not warn for a first-slot aria-label when Field.Label is associated** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "does not warn for a first-slot aria-label when a field label is associated".
51. `otp-52` **throws a descriptive error when rendered outside <OTPField.Root>** (browser; covered)
    brn-input-otp.base-ui-input-labels.spec.ts: "throws a descriptive error when rendered outside the OTP root". Angular cannot render the slot outside the root; the error names the missing root.

## OTPFieldRoot.react17.test.tsx

1. `otp-53` **omits generated slot ids during SSR until the client fallback is assigned** (react-only: React 17 id fallback)

## OTPFieldRoot.test.tsx

1. `otp-54` **describeConformance in OTPFieldRoot.test.tsx** (react-only: ref type and render prop)
2. `otp-55` **hiddenInputSizeTests in OTPFieldRoot.test.tsx** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "grows the unnamed hidden input from zero size to an on-screen 1px box when reported invalid". Base UI's shared `hiddenInputSizeTests` suite.

### value handling

1. `otp-56` **splits the default value across inputs** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "splits the default value across inputs".
2. `otp-57` **clamps an overlong default value to the rendered slot count** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "clamps an overlong default value to the rendered slot count". brn-input-otp.base-ui-root-value.spec.ts: "renders the hidden input with the value as it is normalized".
3. `otp-58` **assigns slot indexes from render order when omitted** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "assigns slot indexes from render order when omitted".
4. `otp-59` **supports grouped layouts without affecting slot counting** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "supports grouped layouts without affecting slot counting".
5. `otp-60` **updates the rendered value in controlled mode** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "updates the rendered value in controlled mode".

### value handling › prop: validationType › built-in filtering

1. `otp-61` **supports alphabetic values when set to `alpha** (browser; covered)
brn-input-otp.base-ui-root-value.spec.ts: "supports alphabetic values when set to `alpha`".
2. `otp-62` **supports typing alphabetic values when set to `alpha** (browser; covered)
brn-input-otp.base-ui-root-value.spec.ts: "supports typing alphabetic values when set to `alpha`".
3. `otp-63` **supports alphanumeric values when set to `alphanumeric** (browser; covered)
brn-input-otp.base-ui-root-value.spec.ts: "supports alphanumeric values when set to `alphanumeric`".
4. `otp-64` **applies single-character validation to each visible slot** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "applies single-character validation to each visible slot".

### value handling › prop: validationType › hidden validation input

1. `otp-65` **renders the hidden validation input with an alphanumeric pattern during SSR** (server; covered)
   brn-input-otp.server.spec.ts: "renders the hidden validation input with an alphanumeric pattern during SSR". A `*.server.spec.ts` test renders with Angular's server platform.
2. `otp-66` **omits the hidden validation pattern when set to `none** (browser; covered)
brn-input-otp.base-ui-root-value.spec.ts: "omits the hidden validation pattern when set to `none`".
3. `otp-67` **allows a custom inputMode when validation is set to `none** (browser; covered)
brn-input-otp.base-ui-root-value.spec.ts: "allows a custom inputMode when validation is set to `none`".
4. `otp-68` **allows overriding the built-in inputMode when needed** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "allows overriding the built-in inputMode when needed".

### value handling › prop: normalizeValue

1. `otp-69` **supports custom normalization when `validationType` is `none** (browser; covered)
brn-input-otp.base-ui-root-value.spec.ts: "supports custom normalization when `validationType`is`none`".
2. `otp-70` **composes with built-in validation and advances focus** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "composes with built-in validation and advances focus".
3. `otp-71` **composes built-in validation and custom normalization for pasted values** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "composes built-in validation and custom normalization for pasted values".
4. `otp-72` **composes built-in validation and custom normalization from a non-first slot** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "composes built-in validation and custom normalization from a non-first slot".

### value handling › prop: onValueChange

1. `otp-73` **fires `input-change` when typing** (browser; missing feature)
   The value part is tested without a tag: brn-input-otp.base-ui-root-value.spec.ts "reports a typed character once through valueChange, without the input-change reason of otp-73". The change reason is not tested: `valueChangeDetails` is the form-control-next output, whose `reason` is always `none`, so the OTP cannot report `input-change`. That needs an engine change in form-control-next (reported to the owner). The 1.x test "preserves the current value when length changes and applies it on the next edit" still carries this id, so the tool counts the trace done although no -next test carries it; it stays open in substance until the reason can be asserted, and the count can only drop once the 1.x spec is removed.
2. `otp-74` **fires `input-clear` when clearing a slot by input** (browser; missing feature)
   Clearing a slot is tested: brn-input-otp.base-ui-input.spec.ts covers the value; The change reason is not tested: `valueChangeDetails` is the form-control-next output, whose `reason` is always `none`, so the OTP cannot report `input-clear`. That needs an engine change in form-control-next (reported to the owner).

### value handling › prop: onValueInvalid

1. `otp-75` **fires when typing is normalized before the OTP value updates** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires the invalid output when %s".
2. `otp-76` **fires when custom normalization removes characters** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires the invalid output when %s".
3. `otp-77` **fires when custom normalization removes characters after built-in validation** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires the invalid output when %s".
4. `otp-78` **fires when built-in validation removes characters before custom normalization expands the value** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires the invalid output when %s".
5. `otp-79` **fires when custom normalization removes all characters after built-in validation** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires the invalid output when %s".
6. `otp-80` **fires `input-paste` when pasted text is normalized before the OTP value updates** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires `input-paste` when pasted text is normalized before the OTP value updates".
7. `otp-81` **fires `input-paste` when custom normalization removes characters after built-in validation** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires `input-paste` when custom normalization removes characters after built-in validation".

### value handling › prop: onValueComplete

1. `otp-82` **fires when typing completes the OTP** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires when typing completes the OTP".
2. `otp-83` **fires `input-paste` when pasting completes the OTP** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires `input-paste` when pasting completes the OTP".
3. `otp-84` **fires `input-paste` when a complete paste replaces a complete OTP** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires `input-paste` when a complete paste replaces a complete OTP".
4. `otp-85` **fires `input-paste` when pasting into a middle slot completes the OTP** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires `input-paste` when pasting into a middle slot completes the OTP".
5. `otp-86` **does not fire when a completion-making paste is canceled** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "does not fire when a completion-making paste is canceled".
6. `otp-87` **does not fire before the OTP becomes complete** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "does not fire before the OTP becomes complete".
7. `otp-88` **does not fire later for a stale controlled completion attempt** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "does not fire later for a stale controlled completion attempt".
8. `otp-89` **fires after an asynchronously accepted controlled completion** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "fires after an asynchronously accepted controlled completion".
9. `otp-90` **does not fire again when a controlled value changes from one complete value to another** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "does not fire again when a controlled value changes from one complete value to another".

### Field

1. `otp-91` **associates Field.Label with the first slot** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "associates the field label with the first slot".
2. `otp-92` **applies the Field description to the group** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "applies the field description to the group".
3. `otp-93` **validates the latest value only after focus leaves the OTP field in onBlur mode** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "validates the latest value only after focus leaves the OTP field in onBlur mode". `validationMode="onBlur"` on `BrnField` inside `BrnForm`; focus moves between slots with `focus()`.

### accessibility

1. `otp-94` **forwards root `aria-describedby` to the group** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "forwards root `aria-describedby` to the group".
2. `otp-95` **forwards root `aria-labelledby` to the group only** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "forwards root `aria-labelledby` to the group only".

### accessibility › prop: autoComplete

1. `otp-96` **applies the default autocomplete to the first slot only** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "applies the default autocomplete to the first slot only".
2. `otp-97` **allows overriding the autocomplete attribute** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "allows overriding the autocomplete attribute".

### prop: disabled

1. `otp-98` **disables every slot and prevents value changes** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "disables every slot and prevents value changes".

### prop: readOnly

1. `otp-99` **marks every slot as readonly and prevents value changes** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "marks every slot as readonly and prevents value changes".
2. `otp-100` **tracks focus state when a readonly slot receives focus** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "tracks focus state when a readonly slot receives focus".

### prop: mask › native masking

1. `otp-101` **renders password slot inputs when enabled** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "renders password slot inputs when enabled".

### prop: mask › slot overrides

1. `otp-102` **allows overriding the input type on individual slots** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "allows overriding the input type on individual slots".

### interactions › typing

1. `otp-103` **fills consecutive slots when typing multiple characters into the first input** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "fills consecutive slots when typing multiple characters into the first input".
2. `otp-104` **replaces consecutive slots when typing multiple characters into a later input** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "replaces consecutive slots when typing multiple characters into a later input".

### interactions › pasting

1. `otp-105` **fills consecutive slots when pasting a code** (browser; missing feature)
   The value part is tested without a tag: brn-input-otp.base-ui-root-value.spec.ts "reports a pasted code once through valueChange, without the input-paste reason of otp-105". The change reason is not tested: `valueChangeDetails` is the form-control-next output, whose `reason` is always `none`, so the OTP cannot report `input-paste`. That needs an engine change in form-control-next (reported to the owner). The 1.x test "displays pasted content in slots" still carries this id, so the tool counts the trace done although no -next test carries it; it stays open in substance until the reason can be asserted, and the count can only drop once the 1.x spec is removed.

### interactions › external value changes

1. `otp-106` **moves focus to the first empty slot when a controlled value is $name while focused** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "moves focus to the first empty slot when a controlled value is %s while focused".
2. `otp-107` **keeps focus on the tab stop when leading slots unmount as the value is cleared** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "keeps focus on the tab stop when leading slots unmount as the value is cleared".
3. `otp-108` **keeps focus on a slot that is still reachable after a controlled value shrinks** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "keeps focus on a slot that is still reachable after a controlled value shrinks".
4. `otp-109` **does not move focus into the field when the value is cleared while focus is outside** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "does not move focus into the field when the value is cleared while focus is outside".
5. `otp-110` **accepts typing and Backspace after a controlled clear while focused** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "accepts typing and Backspace after a controlled clear while focused".

### interactions › keyboard

1. `otp-111` **removes a character and moves focus to the previous slot with backspace** (browser; missing feature)
   Backspace and the focus move are tested: brn-input-otp.base-ui-input-keyboard.spec.ts "deletes the current character and moves focus to the previous slot on backspace". The change reason is not tested: `valueChangeDetails` is the form-control-next output, whose `reason` is always `none`, so the OTP cannot report `keyboard`. That needs an engine change in form-control-next (reported to the owner).
2. `otp-112` **does not fire `onValueChange` for Delete on an empty slot** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "does not change the value for Delete on an empty slot".
3. `otp-113` **does not fire `onValueChange` for Backspace on an already-empty first slot** (browser; covered)
   brn-input-otp.base-ui-root.spec.ts: "does not change the value for Backspace on an already-empty first slot".
4. `otp-114` **does not move focus later for a stale controlled change** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "does not move focus later for a stale controlled change".
5. `otp-115` **moves focus after an asynchronously accepted controlled change** (browser; covered)
   brn-input-otp.base-ui-root-value.spec.ts: "moves focus after an asynchronously accepted controlled change".

### Form

1. `otp-116` **blocks form submission while the code is incomplete** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "blocks form submission while the code is incomplete".
2. `otp-117` **allows form submission when the code is complete** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "allows form submission when the code is complete".
3. `otp-118` **renders the hidden validation input with the provided name** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "renders the hidden validation input with the provided name".
4. `otp-119` **redirects hidden validation input focus to the first visible slot** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "redirects hidden validation input focus to the first visible slot".
5. `otp-120` **accepts valid hidden-input autofill and moves focus to the first slot when autofill is cleared** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "accepts valid hidden-input autofill and moves focus to the first slot when autofill is cleared".
6. `otp-121` **handles password manager autofill through the hidden input** (browser; missing feature)
   Autofill through the hidden input is tested: brn-input-otp.base-ui-form.spec.ts "accepts valid hidden-input autofill and moves focus to the first slot when autofill is cleared", and the invalid and complete outputs with their reasons in brn-input-otp.base-ui-root-value.spec.ts. The change reason is not tested: `valueChangeDetails` is the form-control-next output, whose `reason` is always `none`, so the OTP cannot report `input-change`. That needs an engine change in form-control-next (reported to the owner).
7. `otp-122` **composes validation and custom normalization during hidden input autofill** (browser; missing feature)
   As otp-121: normalization during autofill is tested (brn-input-otp.base-ui-root-value.spec.ts "composes built-in validation and custom normalization for pasted values"); The change reason is not tested: `valueChangeDetails` is the form-control-next output, whose `reason` is always `none`, so the OTP cannot report `input-change`. That needs an engine change in form-control-next (reported to the owner).
8. `otp-123` **ignores hidden-input autofill when $lockState inside Field** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "ignores hidden-input autofill when %s inside a field". `BrnForm` with `errors` and `BrnField`. A family: one line.
9. `otp-124` **ignores hidden-input autofill when $lockState outside Field** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "ignores hidden-input autofill when %s outside a field". A family: one line.

### Form › prop: autoSubmit

1. `otp-125` **does not auto-submit the owning form when the OTP becomes complete by default** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "does not auto-submit the owning form when the OTP becomes complete by default".
2. `otp-126` **submits its own form when an unscoped control in another form mounts later** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "submits its own form when an unscoped control in another form mounts later".
3. `otp-127` **submits the hidden input form when $name** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "submits the hidden input form when %s". The test portal moves the root or the slots out of the form; the hidden input stays in it.
4. `otp-128` **submits the completed named OTP value from the owning form when enabled** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "submits the completed named OTP value from the owning form when enabled".
5. `otp-129` **keeps the completed value when the owning form has no requestSubmit method** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "keeps the completed value when the owning form has no requestSubmit method".
6. `otp-130` **does not call flushSync inside a layout effect when auto-submitting a Base UI Form** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "auto-submits a field form without console errors". React's `flushSync` has no Angular counterpart; the test keeps the observable part: `BrnForm` submits once and nothing is logged.
7. `otp-131` **blocks invalid Base UI Form auto-submit without calling flushSync inside a layout effect** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "blocks an invalid field form auto-submit without console errors". As otp-130: the invalid field blocks the submit and shows its error, and nothing is logged.
8. `otp-132` **keeps focus on the first invalid field when auto-submit is blocked** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "keeps focus on the first invalid field when auto-submit is blocked".
9. `otp-133` **does not submit the owning form before the OTP becomes complete when enabled** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "does not submit the owning form before the OTP becomes complete when enabled".

### Form › prop: form

1. `otp-134` **submits an associated external form when used with `autoSubmit** (browser; covered)
brn-input-otp.base-ui-form.spec.ts: "submits an associated external form when used with `autoSubmit`".
2. `otp-135` **does not submit an ancestor form when the explicit form id is not a form** (browser; covered)
   brn-input-otp.base-ui-form.spec.ts: "does not submit an ancestor form when the explicit form id is not a form".

### Form › server-side rendering

1. `otp-136` **renders visible inputs with unique IDs** (server; covered)
   brn-input-otp.server.spec.ts: "renders visible inputs with unique IDs". A `*.server.spec.ts` test.
2. `otp-137` **renders a hidden validation input with the provided length** (server; covered)
   brn-input-otp.server.spec.ts: "renders a hidden validation input with the provided length". A `*.server.spec.ts` test.

### [data-focused] without a blur event

1. `otp-138` **is removed when the focused field becomes disabled** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "is removed when the focused field becomes disabled".
2. `otp-139` **is removed when the focused field unmounts** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "is removed when the focused field unmounts".
3. `otp-140` **is kept when a previously focused slot unmounts after focus moves to a sibling** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "is kept when a previously focused slot unmounts after focus moves to a sibling".
4. `otp-141` **is removed when the focused slot unmounts but its field remains** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "is removed when the focused slot unmounts but its field remains".

### top level

1. `otp-142` **updates standalone filled and focused state on the root** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "updates standalone filled and focused state on the root".
2. `otp-143` **sets `data-complete` when all slots are filled** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "sets `data-complete` when all slots are filled".
3. `otp-144` **renders a fallback hidden input id when name is not provided** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "renders a fallback hidden input id when name is not provided".
4. `otp-145` **warns when length does not match the rendered input count** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "warns when length does not match the rendered input count". Our dev-mode warning names the length and the count.
5. `otp-146` **warns with singular input wording when one input is rendered** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "warns with singular input wording when one input is rendered". As otp-145.
6. `otp-147` **warns when length is not a positive integer (%p)** (browser; covered)
   brn-input-otp.base-ui-root-state.spec.ts: "warns when length is not a positive integer (%p)". A family: one line.

## otp.test.ts

1. `otp-148` **removes whitespace from pasted values** (model; covered)
   model/brn-input-otp-value.spec.ts: "removes whitespace from pasted values".
2. `otp-149` **returns an empty string when stripping nullish values** (model; covered)
   model/brn-input-otp-value.spec.ts: "returns an empty string when stripping nullish values".
3. `otp-150` **normalizes, filters, and clamps numeric values** (model; covered)
   model/brn-input-otp-value.spec.ts: "normalizes, filters, and clamps numeric values".
4. `otp-151` **normalizes alphabetic values** (model; covered)
   model/brn-input-otp-value.spec.ts: "normalizes alphabetic values".
5. `otp-152` **normalizes alphanumeric values** (model; covered)
   model/brn-input-otp-value.spec.ts: "normalizes alphanumeric values".
6. `otp-153` **returns an empty string for nullish input values** (model; covered)
   model/brn-input-otp-value.spec.ts: "returns an empty string for nullish input values".
7. `otp-154` **uses custom normalization when validationType is none** (model; covered)
   model/brn-input-otp-value.spec.ts: "uses custom normalization when validationType is none".
8. `otp-155` **applies custom normalization after built-in validation** (model; covered)
   model/brn-input-otp-value.spec.ts: "applies custom normalization after built-in validation".
9. `otp-156` **filters custom normalization output through built-in validation** (model; covered)
   model/brn-input-otp-value.spec.ts: "filters custom normalization output through built-in validation".
10. `otp-157` **clamps values after custom normalization** (model; covered)
    model/brn-input-otp-value.spec.ts: "clamps values after custom normalization".
11. `otp-158` **returns an empty string for negative lengths** (model; covered)
    model/brn-input-otp-value.spec.ts: "returns an empty string for negative lengths".
12. `otp-159` **replaces values from the middle of the OTP** (model; covered)
    model/brn-input-otp-value.spec.ts: "replaces values from the middle of the OTP".
13. `otp-160` **replaces values from the first slot** (model; covered)
    model/brn-input-otp-value.spec.ts: "replaces values from the first slot".
14. `otp-161` **replaces values at the last slot** (model; covered)
    model/brn-input-otp-value.spec.ts: "replaces values at the last slot".
15. `otp-162` **applies custom normalization when replacing OTP values** (model; covered)
    model/brn-input-otp-value.spec.ts: "applies custom normalization when replacing OTP values".
16. `otp-163` **preserves suffix characters when custom normalization removes part of a middle replacement** (model; covered)
    model/brn-input-otp-value.spec.ts: "preserves suffix characters when custom normalization removes part of a middle replacement".
17. `otp-164` **removes a character from the first slot** (model; covered)
    model/brn-input-otp-value.spec.ts: "removes a character from the first slot".
18. `otp-165` **removes a character from the last slot** (model; covered)
    model/brn-input-otp-value.spec.ts: "removes a character from the last slot".
19. `otp-166` **leaves the value unchanged when removing an out-of-bounds index** (model; covered)
    model/brn-input-otp-value.spec.ts: "leaves the value unchanged when removing an out-of-bounds index".

# ng-primitives input OTP tests

## input-otp-component.test.ts

### InputOtp (reusable component) — standalone

1. `ngotp-1` **renders the configured number of slots** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "renders the configured number of slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-2` **forwards the aria-label onto the hidden input** (browser; deliberate difference; not applicable)
   A deliberate difference. ng-primitives forwards an `aria-label` to its one hidden input, the input users type into. Base UI's hidden input is `aria-hidden`, takes no focus and only carries the name, validation and autofill (otp-119). The OTP is named on its group (`aria-label` or `aria-labelledby` on the root, otp-95) and its slots through a label (otp-47, otp-91). ng-primitives `input-otp-component.test.ts:16`.
3. `ngotp-3` **derives maxlength from the length input** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "derives maxlength from the length input". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-4` **defaults inputmode to numeric** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "defaults inputmode to numeric". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
5. `ngotp-5` **spreads a typed value across the slots** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "spreads a typed value across the slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
6. `ngotp-6` **reflects the disabled input onto the hidden input** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "reflects the disabled input onto the hidden input". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
7. `ngotp-7` **does not accept typing while disabled** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "does not accept typing while disabled". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
8. `ngotp-8` **shows a placeholder in empty slots** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "shows a placeholder in empty slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

## input-otp-forms.test.ts

### InputOtp (reusable component) — template-driven forms

1. `ngotp-9` **reflects the initial [(ngModel)] value across the slots** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "reflects the initial [(ngModel)] value across the slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-10` **binds with [(ngModel)] two-way on typing** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "binds with [(ngModel)] two-way on typing". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### InputOtp (reusable component) — reactive forms

1. `ngotp-11` **reflects the initial form control value** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "reflects the initial form control value". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-12` **updates the form control on typing and the DOM on setValue** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "updates the form control on typing and the DOM on setValue". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-13` **reflects the disabled state from the form control** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "reflects the disabled state from the form control". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-14` **does not accept typing while the form control is disabled** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "does not accept typing while the form control is disabled". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
5. `ngotp-15` **marks the control as touched once the OTP is complete** (browser; deliberate difference; not applicable)
   A deliberate difference. ng-primitives marks the control touched once the code is complete; Base UI marks it touched when focus leaves the field (otp-93), which is also the Angular default. ng-primitives `input-otp-forms.test.ts:146`.
6. `ngotp-16` **clears the slots when the control is reset** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "clears the slots when the control is reset". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
7. `ngotp-17` **does not loop writeValue back through onChange (regression)** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "does not loop writeValue back through onChange (regression)". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

## input-otp-primitive.test.ts

### NgpInputOtp › roles & attributes

1. `ngotp-18` **renders the container, hidden input, and slots** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "renders the container, hidden input, and slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-19` **exposes autocomplete="one-time-code" on the hidden input** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "exposes autocomplete="one-time-code" on the hidden input". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-20` **gives every slot role="presentation"** (browser; deliberate difference; not applicable)
   A deliberate difference. Each slot is a native textbox (Base UI otp-3); `role="presentation"` would hide the inputs users type into. ng-primitives `input-otp-primitive.test.ts:53`.
4. `ngotp-21` **auto-assigns slot indices in registration order** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "auto-assigns slot indices in registration order". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
5. `ngotp-22` **derives maxlength from the number of slots** (browser; deliberate difference; not applicable)
   A deliberate difference. `maxlength` comes from `length`, which Base UI requires so the root can clamp a value before its slots exist; it is not derived from the slot count. `maxlength` equal to `length` is tested (otp-57, ngotp-3); a slot count that differs from `length` only warns (otp-145). ng-primitives `input-otp-primitive.test.ts:66`.
6. `ngotp-23` **derives a different maxlength for a different slot count** (browser; deliberate difference; not applicable)
   As ngotp-22. ng-primitives `input-otp-primitive.test.ts:71`.
7. `ngotp-24` **reflects the pattern attribute onto the input** (browser; deliberate difference; not applicable)
   A deliberate difference. The pattern comes from `validationType`, as in Base UI (otp-64, otp-66), not from a free pattern input; a `pattern` written on a slot still wins (iotp-4). ng-primitives `input-otp-primitive.test.ts:76`.
8. `ngotp-25` **reflects the input mode onto the input** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "reflects the input mode onto the input". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
9. `ngotp-26` **defaults the input mode to text** (browser; deliberate difference; not applicable)
   A deliberate difference. The default input mode is `numeric`, from Base UI's default `validationType` (ngotp-4). ng-primitives `input-otp-primitive.test.ts:86`.

### NgpInputOtp › initial value

1. `ngotp-27` **spreads the initial value across the slots** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "spreads the initial value across the slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-28` **renders empty slots for an empty value** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "renders empty slots for an empty value". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-29` **only displays as many characters as there are slots** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "only displays as many characters as there are slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-30` **marks filled slots with data-filled** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "marks filled slots with data-filled". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › typing / entry

1. `ngotp-31` **distributes typed characters across the slots** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "distributes typed characters across the slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-32` **marks slots as filled as characters are entered** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "marks slots as filled as characters are entered". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-33` **rejects characters that do not match the pattern** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "rejects characters that do not match the pattern". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-34` **caps typed input at the number of slots** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "caps typed input at the number of slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
5. `ngotp-35` **types through the real input via the keyboard** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "types through the real input via the keyboard". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › paste

1. `ngotp-36` **fills every slot from a full pasted code** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "fills every slot from a full pasted code". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-37` **accepts a partial pasted code** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "accepts a partial pasted code". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-38` **strips pattern-violating characters from the paste** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "strips pattern-violating characters from the paste". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-39` **caps a pasted code longer than the slots** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "caps a pasted code longer than the slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
5. `ngotp-40` **applies a custom paste transformer before validation** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "applies a custom paste transformer before validation". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › backspace / delete

1. `ngotp-41` **shortens the value and moves the active slot backwards** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "shortens the value and moves the active slot backwards". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-42` **clears back to empty** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "clears back to empty". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › focus, selection & navigation

1. `ngotp-43` **activates the first slot on focus** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "activates the first slot on focus". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-44` **shows a caret in the empty focused slot** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "shows a caret in the empty focused slot". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-45` **advances the active/caret slot as characters are entered** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "advances the active/caret slot as characters are entered". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-46` **keeps the last slot active (no caret) once the code is complete** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "keeps the last slot active (no caret) once the code is complete". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
5. `ngotp-47` **removes the active state on blur** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "removes the active state on blur". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
6. `ngotp-48` **focuses the input when a slot is clicked** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "focuses the OTP when a slot is clicked". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › placeholder

1. `ngotp-49` **shows the placeholder in empty slots and flags them** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "shows the placeholder in empty slots and flags them". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-50` **does not show the placeholder in filled slots** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "does not show the placeholder in filled slots". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › disabled

1. `ngotp-51` **reflects the disabled attribute onto the input** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "reflects the disabled attribute onto the input". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-52` **ignores typing while disabled** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "ignores typing while disabled". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-53` **ignores paste while disabled** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "ignores paste while disabled". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-54` **does not focus the input when a slot is clicked while disabled** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "does not focus the input when a slot is clicked while disabled". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › directive API

1. `ngotp-55` **focuses the hidden input via the input directive focus()** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "focuses the OTP through the root focus()". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-56` **emits valueChange as the value changes** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "emits valueChange as the value changes". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-57` **emits complete only once the OTP is fully entered** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "emits complete only once the OTP is fully entered". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-58` **does not re-emit valueChange when the value is unchanged** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "does not re-emit valueChange when the value is unchanged". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › state observables

1. `ngotp-59` **emits state.valueChange as the value changes** (not applicable)
   The ng-primitives state object; ours has outputs (ngotp-56 to ngotp-58).
2. `ngotp-60` **does not emit state.valueChange when the value is unchanged** (not applicable)
   As ngotp-59.
3. `ngotp-61` **emits state.complete only once the OTP reaches maxLength** (not applicable)
   As ngotp-59.
4. `ngotp-62` **does not emit state.complete when a complete value is shortened** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "does not emit complete when a complete value is shortened". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › programmatic value updates

1. `ngotp-63` **updates the slots when the bound value changes** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "updates the slots when the bound value changes". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-64` **keeps the hidden input value in sync after a programmatic change** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "keeps the hidden input value in sync after a programmatic change". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › interaction data attributes

1. `ngotp-65` **toggles data-hover on mouse enter/leave** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "toggles data-hover on mouse enter/leave". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-66` **toggles data-press on pointer down/up** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "toggles data-press on pointer down/up". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

### NgpInputOtp › slot registration lifecycle

1. `ngotp-67` **updates maxlength and re-indexes when a slot is removed** (browser; deliberate difference; not applicable)
   A deliberate difference. Re-indexing is tested (brn-input-otp.ngp-primitive.spec.ts "re-indexes the slots when a slot is removed"); `maxlength` follows `length`, not the slot count (ngotp-22). ng-primitives `input-otp-primitive.test.ts:624`.

## input-otp-reset.test.ts

### NgpInputOtp reset

1. `ngotp-68` **should start from an empty input after a typed code is cleared through the binding** (browser; covered)
   brn-input-otp.ngp-primitive.spec.ts: "should start from an empty input after a typed code is cleared through the binding". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

## input-otp-signal-forms.test.ts

### InputOtp (reusable component) — signal forms

1. `ngotp-69` **reflects the initial field value** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "reflects the initial field value". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
2. `ngotp-70` **updates the model on typing and the DOM on a model change** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "updates the model on typing and the DOM on a model change". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
3. `ngotp-71` **reflects the disabled state from the field** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "reflects the disabled state from the field". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
4. `ngotp-72` **does not accept typing while the field is disabled** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "does not accept typing while the field is disabled". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
5. `ngotp-73` **marks the field as touched once the OTP is complete** (browser; deliberate difference; not applicable)
   As ngotp-15, for signal forms. ng-primitives `input-otp-signal-forms.test.ts:97`.
6. `ngotp-74` **clears the slots when the model is cleared** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "clears the slots when the model is cleared". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.
7. `ngotp-75` **reports validation errors from the field** (browser; covered)
   brn-input-otp.ngp-forms.spec.ts: "reports validation errors from the field". ng-primitives types into its one input; here that is the hidden input's autofill path or a slot, and the slots are inputs, so text content is read as their value and a placeholder is their `placeholder` attribute.

# input-otp library tests

The Playwright tests of the input-otp library 1.5.0 (`apps/playground/src/tests`), file by file. Each runs a playground page in a browser. The `test.skip(process.env.CI === true, …)` call in `base.selections.spec.ts` only skips its block in CI; it is not a test and has no id.

## apps/playground/src/tests/base.delete-word.spec.ts

### Backspace

1. `iotp-1` **should backspace previous word (even if there is not a selected character)** (browser; covered)
   brn-input-otp.input-otp.spec.ts: "should backspace previous word (even if there is not a selected character)". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.
2. `iotp-2` **should backspace selected char** (browser; deliberate difference; not applicable)
   A deliberate difference. Ctrl/Cmd+Backspace clears the whole code in Base UI (otp-38). A plain Backspace on the selected slot gives upstream's `12356` (otp-36).

### Delete

3. `iotp-3` **should forward-delete character when pressing delete** (browser; covered)
   brn-input-otp.input-otp.spec.ts: "should forward-delete character when pressing delete". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.

## apps/playground/src/tests/base.props.spec.ts

### Props tests

4. `iotp-4` **should receive props accordingly** (browser; covered)
   brn-input-otp.input-otp.spec.ts: "should receive props accordingly". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.

## apps/playground/src/tests/base.render.spec.ts

### Base tests - Render

5. `iotp-5` **should expose focus flags** (browser; covered)
   brn-input-otp.input-otp.spec.ts: "should expose focus flags". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.
6. `iotp-6` **should expose hover flags** (browser; covered)
   brn-input-otp.input-otp.spec.ts: "should expose hover flags". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.

## apps/playground/src/tests/base.selections.spec.ts

### Base tests - Selections

7. `iotp-7` **should replace selected char if another is pressed** (browser; covered)
   brn-input-otp.input-otp.spec.ts: "should replace selected char if another is pressed". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.
8. `iotp-8` **should replace last char if another one is pressed** (browser; covered)
   brn-input-otp.input-otp.spec.ts: "should replace last char if another one is pressed". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.
9. `iotp-9` **should move slot selection with arrow keys when input is full** (browser; covered)
   brn-input-otp.input-otp.spec.ts: "should move slot selection with arrow keys when input is full". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.
10. `iotp-10` **should select previous slot when pressing arrow left in insert mode** (browser; covered)
    brn-input-otp.input-otp.spec.ts: "should select previous slot when pressing arrow left in insert mode". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.

### Base tests - Shift Selections

11. `iotp-11` **should replace multi-selected chars if another is pressed** (browser; deliberate difference; not applicable)
    A deliberate difference. Each slot is its own input, so there is no selection across slots; Shift+Arrow moves one slot as Arrow does (Base UI reads no Shift), and typing replaces that one slot. Upstream skips this test in CI.

## apps/playground/src/tests/base.slot.spec.ts

### Base tests - Slots

12. `iotp-12` **should expose the slot value** (browser; covered)
    brn-input-otp.input-otp.spec.ts: "should expose the slot value". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.

## apps/playground/src/tests/base.typing.spec.ts

### Base tests - Typing

13. `iotp-13` **should start as empty value** (browser; covered)
    brn-input-otp.input-otp.spec.ts: "should start as empty value". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.
14. `iotp-14` **should change the input value** (browser; covered)
    brn-input-otp.input-otp.spec.ts: "should change the input value". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.
15. `iotp-15` **should prevent typing greater than max length** (browser; covered)
    brn-input-otp.input-otp.spec.ts: "should prevent typing greater than max length". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.

## apps/playground/src/tests/pwm-space.spec.ts

### Password manager badge space

16. `iotp-16` **pushes the badge when the gutter fits** (browser; not applicable)
    input-otp widens its one transparent input so a password manager badge does not cover the last slot. With one input per slot there is no wide input to push; as in Base UI only the first slot has `maxlength`, so a password manager places its bubble there.
17. `iotp-17` **does not push inside a constrained scroll container** (browser; not applicable)
    As iotp-16.

## apps/playground/src/tests/with-autofocus.spec.ts

### With autofocus tests

18. `iotp-18` **should autofocus** (browser; covered)
    brn-input-otp.input-otp.spec.ts: "should autofocus". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.

## apps/playground/src/tests/with-on-complete.spec.ts

### With on complete tests

19. `iotp-19` **should change the input value** (browser; covered)
    brn-input-otp.input-otp.spec.ts: "should disable the input on complete". The Playwright test runs on our slots with the real keyboard; input-otp's slot selection (`data-input-otp-mss`/`mse`) is the focused slot's own selection.

# Our own traces

## Angular-specific

1. `ng-otp-1` **typing on a full code replaces the last character** (browser; covered)
   brn-input-otp-1x-keyboard.spec.ts: "enforces length". brn-input-otp-1x-keyboard.spec.ts: "replaces last character when exceeding length".
2. `ng-otp-2` **keeps the value when length or slotPattern changes, and applies them on the next edit** (browser; deliberate difference; not applicable)
   The 1.x behaviour. In the rewrite the shown value is normalized to `length` and `validationType` at once, as Base UI does (otp-56, otp-57); the form value stays as written until the next edit. Migration row input-otp-1x:normalized-on-render.
3. `ng-otp-3` **works on an input of type number, which has no selection range** (browser; covered)
   brn-input-otp-1x-keyboard.spec.ts: "does not call setSelectionRange on unsupported input types".
4. `ng-otp-4` **forceInvalid sets aria-invalid on the input and marks the slots** (browser; covered)
   brn-input-otp-1x.spec.ts: "reflects forceInvalid as aria-invalid on the input". helm hlm-input-otp.spec.ts: "applies forceInvalid to the inputs and slots".
5. `ng-otp-5` **aria-invalid on the input follows the error state matcher and can be overridden; the host never has it** (browser; covered)
   brn-input-otp-1x.spec.ts: "lets the input override aria-invalid". helm hlm-input-otp.spec.ts: "announces invalidity on the inputs only when the error state matcher reports it".
6. `ng-otp-6` **autofocus focuses the input after the first render, and only when set** (browser; covered)
   brn-input-otp-1x.spec.ts: "autofocus input". brn-input-otp-1x.spec.ts: "input should not be autofocused if not explicitly requested".
7. `ng-otp-7` **the root works as the `brn-input-otp` element** (browser; covered)
   brn-input-otp-1x.spec.ts: "supports the brn-input-otp element selector".
8. `ng-otp-8` **the helm input merges custom classes with its defaults** (browser; covered)
   helm hlm-input-otp.spec.ts: "applies the default input classes and merges custom classes".
9. `ng-otp-9` **mask shows maskChar in filled slots only** (browser; deliberate difference; not applicable)
   The 1.x behaviour. `mask` renders password inputs, masked by the browser, as Base UI does (otp-101); there is no mask character. Empty slots stay empty (old-otp-14). Migration row input-otp-1x:mask-native.
10. `ng-otp-10` **a reactive form control on the helm root receives the typed code** (browser; covered)
    helm hlm-input-otp.spec.ts: "supports reactive forms on the hlm root".
11. `ng-otp-11` **renders and fills any number of slots** (browser; covered)
    brn-input-otp-1x.spec.ts: "works with %i digits". brn-input-otp-1x.spec.ts: "creates correct number of slots for length %i".

## 1.x

Every 1.x test of the input OTP, once, under its spec file, with its title word for word. A trace is done when a test of the rewrite carries its id, or when its note says `breaking input-otp-1x:<row>` and that row is in the 1.x migration.

### libs/brain/input-otp/src/lib/brn-input-otp.spec.ts

1. `old-otp-1` **supports the brn-input-otp element selector** (browser; covered)
   brn-input-otp-1x.spec.ts: "supports the brn-input-otp element selector".
2. `old-otp-2` **renders with correct number of slots** (browser; covered)
   brn-input-otp-1x.spec.ts: "renders with correct number of slots".
3. `old-otp-3` **renders input with correct attributes** (browser; breaking input-otp-1x:single-input)
   The single input is gone; `id`, `autoComplete` and `inputMode` on the root reach the first slot (iotp-4, otp-97, otp-68), and the brain input has no `data-slot`.
4. `old-otp-4` **renders with default input mode numeric** (browser; covered)
   brn-input-otp-1x.spec.ts: "renders with default input mode numeric".
5. `old-otp-5` **starts empty** (browser; covered)
   brn-input-otp-1x.spec.ts: "starts empty". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
6. `old-otp-6` **accepts typed input up to length** (browser; covered)
   brn-input-otp-1x.spec.ts: "accepts typed input up to length". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
7. `old-otp-7` **displays characters in slots** (browser; covered)
   brn-input-otp-1x.spec.ts: "displays characters in slots".
8. `old-otp-8` **enforces length** (browser; covered)
   brn-input-otp-1x-keyboard.spec.ts: "enforces length". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
9. `old-otp-9` **replaces last character when exceeding length** (browser; covered)
   brn-input-otp-1x-keyboard.spec.ts: "replaces last character when exceeding length". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
10. `old-otp-10` **moves caret as user types** (browser; covered)
    brn-input-otp-1x.spec.ts: "moves caret as user types". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
11. `old-otp-11` **shows caret in last slot when complete** (browser; covered)
    brn-input-otp-1x.spec.ts: "shows caret in last slot when complete". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
12. `old-otp-12` **masks filled slots while keeping the raw value** (browser; breaking input-otp-1x:mask-native)
    The slots are password inputs (otp-101) instead of showing `•`.
13. `old-otp-13` **supports a custom mask character** (browser; breaking input-otp-1x:mask-native)
14. `old-otp-14` **does not mask empty slots** (browser; covered)
    brn-input-otp-1x.spec.ts: "does not mask empty slots".
15. `old-otp-15` **filters characters that do not match the pattern** (browser; covered)
    brn-input-otp-1x.spec.ts: "filters characters that do not match the pattern". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
16. `old-otp-16` **filters pasted characters** (browser; covered)
    brn-input-otp-1x.spec.ts: "filters pasted characters". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
17. `old-otp-17` **normalizes an external value** (browser; covered)
    brn-input-otp-1x.spec.ts: "normalizes an external value". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
18. `old-otp-18` **supports alphanumeric patterns** (browser; covered)
    brn-input-otp-1x.spec.ts: "supports alphanumeric patterns". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
19. `old-otp-19` **does not call setSelectionRange on unsupported input types** (browser; covered)
    brn-input-otp-1x-keyboard.spec.ts: "does not call setSelectionRange on unsupported input types". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
20. `old-otp-20` **preserves the current value when length changes and applies it on the next edit** (browser; breaking input-otp-1x:normalized-on-render)
21. `old-otp-21` **preserves the current value when slotPattern changes and applies it on the next edit** (browser; breaking input-otp-1x:normalized-on-render)
    Also input-otp-1x:slot-pattern.
22. `old-otp-22` **handles paste with exact length** (browser; covered)
    brn-input-otp-1x.spec.ts: "handles paste with exact length". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
23. `old-otp-23` **handles paste with content longer than length** (browser; covered)
    brn-input-otp-1x.spec.ts: "handles paste with content longer than length". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
24. `old-otp-24` **handles paste with content shorter than length** (browser; covered)
    brn-input-otp-1x.spec.ts: "handles paste with content shorter than length". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
25. `old-otp-25` **displays pasted content in slots** (browser; covered)
    brn-input-otp-1x.spec.ts: "displays pasted content in slots".
26. `old-otp-26` **reflects forceInvalid as aria-invalid on the input** (browser; covered)
    brn-input-otp-1x.spec.ts: "reflects forceInvalid as aria-invalid on the input".
27. `old-otp-27` **lets the input override aria-invalid** (browser; covered)
    brn-input-otp-1x.spec.ts: "lets the input override aria-invalid".
28. `old-otp-28` **applies a manual aria-describedby without a Field** (browser; covered)
    brn-input-otp-1x.spec.ts: "applies a manual aria-describedby without a Field".
29. `old-otp-29` **disables input when disabled prop is true** (browser; covered)
    brn-input-otp-1x.spec.ts: "disables input when disabled prop is true".
30. `old-otp-30` **does not accept input when disabled** (browser; covered)
    brn-input-otp-1x.spec.ts: "does not accept input when disabled".
31. `old-otp-31` **autofocus input** (browser; covered)
    brn-input-otp-1x.spec.ts: "autofocus input".
32. `old-otp-32` **input should not be autofocused if not explicitly requested** (browser; covered)
    brn-input-otp-1x.spec.ts: "input should not be autofocused if not explicitly requested".
33. `old-otp-33` **applies focus state when focused** (browser; covered)
    brn-input-otp-1x.spec.ts: "applies focus state when focused".
34. `old-otp-34` **removes focus state on blur** (browser; covered)
    brn-input-otp-1x.spec.ts: "removes focus state on blur".
35. `old-otp-35` **marks active slot correctly** (browser; covered)
    brn-input-otp-1x.spec.ts: "marks active slot correctly". The 1.x test on the rewrite: the value is read from the hidden input and `data-active` is a present-or-absent attribute (input-otp-1x:data-active).
36. `old-otp-36` **shows fake caret only in current slot** (browser; covered)
    brn-input-otp-1x.spec.ts: "shows fake caret only in current slot".
37. `old-otp-37` **does not show caret when input is complete** (browser; covered)
    brn-input-otp-1x.spec.ts: "does not show caret when input is complete".
38. `old-otp-38` **renders empty slots correctly** (browser; covered)
    brn-input-otp-1x.spec.ts: "renders empty slots correctly".
39. `old-otp-39` **renders partially filled slots correctly** (browser; covered)
    brn-input-otp-1x.spec.ts: "renders partially filled slots correctly".
40. `old-otp-40` **supports numeric input mode** (browser; covered)
    brn-input-otp-1x.spec.ts: "supports %s input mode".
41. `old-otp-41` **supports text input mode** (browser; covered)
    brn-input-otp-1x.spec.ts: "supports %s input mode".
42. `old-otp-42` **supports tel input mode** (browser; covered)
    brn-input-otp-1x.spec.ts: "supports %s input mode".
43. `old-otp-43` **works with 4 digits** (browser; covered)
    brn-input-otp-1x.spec.ts: "works with %i digits".
44. `old-otp-44` **works with 8 digits** (browser; covered)
    brn-input-otp-1x.spec.ts: "works with %i digits".
45. `old-otp-45` **creates correct number of slots for different lengths** (browser; covered)
    brn-input-otp-1x.spec.ts: "creates correct number of slots for length %i".

### libs/helm/input-otp/src/lib/hlm-input-otp.spec.ts

1. `old-otp-46` **renders a hidden input and six slots** (browser; covered)
   helm hlm-input-otp.spec.ts: "renders a hidden input and six slots".
2. `old-otp-47` **renders typed characters in the slots** (browser; covered)
   helm hlm-input-otp.spec.ts: "renders typed characters in the slots".
3. `old-otp-48` **applies the default input classes and merges custom classes** (browser; covered)
   helm hlm-input-otp.spec.ts: "applies the default input classes and merges custom classes".
4. `old-otp-49` **masks filled slots and supports a custom mask character** (browser; breaking input-otp-1x:mask-native)
5. `old-otp-50` **filters characters using the slotPattern input** (browser; covered)
   helm hlm-input-otp.spec.ts: "filters characters by the validation type".
6. `old-otp-51` **supports reactive forms on the hlm root** (browser; covered)
   helm hlm-input-otp.spec.ts: "supports reactive forms on the hlm root".
7. `old-otp-52` **announces invalidity on the input only when the error state matcher reports it** (browser; covered)
   helm hlm-input-otp.spec.ts: "announces invalidity on the inputs only when the error state matcher reports it".
8. `old-otp-53` **applies forceInvalid to the input and slots** (browser; covered)
   helm hlm-input-otp.spec.ts: "applies forceInvalid to the inputs and slots".
9. `old-otp-54` **lets consumers override aria-invalid on the input** (browser; breaking input-otp-1x:aria-invalid-slot)
   Each slot takes its own `aria-invalid` (old-otp-27).
10. `old-otp-55` **forwards aria-describedby to the input without a Field** (browser; breaking input-otp-1x:described-by-group)
    The root `aria-describedby` describes the group (otp-94).
11. `old-otp-56` **keeps slot level forceInvalid working** (browser; covered)
    helm hlm-input-otp.spec.ts: "keeps slot level forceInvalid working".
12. `old-otp-57` **merges consumer and Field descriptions on the input** (browser; breaking input-otp-1x:described-by-group)
    The group merges its own and the field description (otp-92).
