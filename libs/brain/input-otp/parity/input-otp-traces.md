# Input OTP traces

Sources, each test listed once:

- Base UI `packages/react/src/otp-field`, commit 37df60d (v1.10.0). Ids `otp-<n>`. Its `describeConformance` and `hiddenInputSizeTests` calls are one line each.
- ng-primitives `packages/ng-primitives/input-otp`, commit 9c4c57d. Ids `ngotp-<n>`.
- Our own Angular-specific traces: ids `ng-otp-<n>`, in the last part.
- shadcn third-party lib input-otp 1.5.0, commit cf81845 (github.com/guilhermerodz/input-otp). Ids `iotp-<n>`: its 20 Playwright tests in `apps/playground/src/tests`, run against the playground pages. It is the third-party reference of the Input OTP row, beside Base UI and ng-primitives.
- 1.x tests of the input OTP, commit 1018df53. Ids `old-otp-<n>`, in the last part.

The OTP (`libs/brain/input-otp`) is one real `<input brnInputOtpInput>` laid over the root, as in the `input-otp` library shadcn uses. The slots (`brn-input-otp-slot`) only show the character at their `index`, the fake caret and `data-active`. The caret is always after the last character. So there is no slot navigation, no slot selection and no edit in the middle of a code: those Base UI tests are `missing feature`. Base UI renders one input per slot plus a hidden input for native form validation; tests about the slot inputs or the hidden input as such are `not applicable`.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, or should, and no test proves it.
- **missing feature**: upstream has an API or behaviour we do not have.
- **not applicable** and **react-only**: the test is about React, or about a part of the other design that ours does not have. The reason follows.

Every test here runs in a browser, so the layer is always `browser`.

Spec files: `brn-input-otp.spec.ts` is in `libs/brain/input-otp/src/lib`, `hlm-input-otp.spec.ts` in `libs/helm/input-otp/src/lib`. There are no e2e tests.

A family (`it.each`) is one line. On a third-party trace, **covered** names the test of ours that proves it, but that test does not carry the id as a tag yet: the inventory was added without touching any test. Until someone adds the tag, the tool counts the trace open and prints a drift warning for it. "Reading" means I read our code and ran nothing.

# Base UI OTP field tests

## OTPFieldInput.android.test.tsx

1. `otp-1` **commits each change during an IME composition** (browser; gap)
   Android only. Ours updates the value on every `input` event, also during a composition, so each change is committed. No test.

## OTPFieldInput.test.tsx

1. `otp-2` **describeConformance in OTPFieldInput.test.tsx** (react-only: ref type and render prop)
2. `otp-3` **renders one textbox per slot** (not applicable)
   Ours has one input by design (the input-otp model shadcn uses); slots only display characters. `ngotp-18` is the check for our model.
3. `otp-4` **moves focus with arrow keys** (browser; missing feature)
   No slot navigation: the caret always sits after the last character, so arrow keys move nothing.
4. `otp-5` **moves focus with arrow keys in RTL** (browser; missing feature)
   As `otp-4`.
5. `otp-6` **redirects focus to the first empty slot when a later empty slot is focused** (browser; covered)
   brn-input-otp.spec.ts: "marks active slot correctly". A slot cannot take focus; the active slot is always the first empty one.
6. `otp-7` **moves focus to the next slot after typing** (browser; covered)
   brn-input-otp.spec.ts: "moves caret as user types".
7. `otp-8` **selects the last slot after typing into it for the first time** (browser; covered)
   brn-input-otp.spec.ts: "shows caret in last slot when complete". Base UI selects the text of the last slot; ours keeps the last slot active.
8. `otp-9` **keeps focus in place when typing is canceled** (browser; gap)
   A consumer `(keydown)` handler that calls `preventDefault()` on the input stops the native input, so the value and active slot stay. No test.
9. `otp-10` **keeps the filled slot selected when typing an invalid character** (browser; covered)
   brn-input-otp.spec.ts: "filters characters that do not match the pattern". The rejected character is dropped and the value does not change.
10. `otp-11` **commits an IME composition once on compositionend instead of per intermediate change** (browser; missing feature)
    No composition handling: the value follows every `input` event, and there is no invalid event or read-only state.
11. `otp-12` **reports characters rejected from a committed IME composition** (browser; missing feature)
    As `otp-11`.
12. `otp-13` **ignores keyboard commands while a composition is buffered** (browser; missing feature)
    As `otp-11`.
13. `otp-14` **does not commit a composition that ends after the field becomes $prop** (browser; missing feature)
    As `otp-11`. A family: one line.
14. `otp-15` **selects the slot value on mousedown** (browser; missing feature)
    No slot selection.
15. `otp-16` **allows a composed mousedown handler to prevent focus** (react-only: composed React event handlers on the part)
16. `otp-17` **allows a composed focus handler to prevent internal focus state** (react-only: composed React event handlers on the part)
17. `otp-18` **allows a composed blur handler to preserve internal focus state** (react-only: composed React event handlers on the part)
18. `otp-19` **moves focus to the next slot when typing the same character into a filled slot** (browser; missing feature)
    No slot navigation or editing of a filled slot.
19. `otp-20` **moves focus to the field boundary with %s** (browser; missing feature)
    As `otp-19`. A family: one line.
20. `otp-21` **stops propagation when ArrowDown moves focus to the empty end slot** (browser; missing feature)
    As `otp-19`.
21. `otp-22` **keeps focus on the empty end slot with ArrowDown** (browser; missing feature)
    As `otp-19`.
22. `otp-23` **keeps focus on the final slot with ArrowDown when the value is complete** (browser; missing feature)
    As `otp-19`.
23. `otp-24` **does not reselect the final slot when typing the same character** (browser; missing feature)
    No slot selection. Typing on a full value replaces the last character (`ng-otp-1`).
24. `otp-25` **moves focus to the first slot with Home** (browser; missing feature)
    No slot navigation.
25. `otp-26` **moves focus to the empty end slot with End** (browser; missing feature)
    As `otp-25`.
26. `otp-27` **moves focus to the field boundaries with %s + arrow keys** (browser; missing feature)
    As `otp-25`. A family: one line.
27. `otp-28` **moves focus to the field boundaries with %s + arrow keys in RTL** (browser; missing feature)
    As `otp-25`. A family: one line.
28. `otp-29` **keeps arrow and home/end navigation working in readonly mode** (browser; missing feature)
    No read-only state and no slot navigation.
29. `otp-30` **leaves vertical arrow navigation unhandled in disabled mode** (browser; missing feature)
    No slot navigation, so there is nothing to leave unhandled.
30. `otp-31` **blocks Delete and Backspace from changing the value in readonly mode** (browser; missing feature)
    No read-only state.
31. `otp-32` **blocks paste from changing the value in readonly mode** (browser; missing feature)
    As `otp-31`.
32. `otp-33` **warns in development when clipboard text cannot be read during paste handling** (browser; missing feature)
    No warning.
33. `otp-34` **ignores a paste event when clipboard text is unavailable** (browser; missing feature)
    Reading: ours prevents the paste and writes the transformed clipboard text, so an empty clipboard clears the value.
34. `otp-35` **allows tabbing out of the field from the active slot** (browser; gap)
    One input: Tab leaves it as any input. No test.
35. `otp-36` **deletes the current character and moves focus to the previous slot on backspace** (browser; gap)
    Backspace removes the last character and the active slot moves back. No test.
36. `otp-37` **deletes the previous filled slot when backspacing on an empty non-first slot** (browser; gap)
    As `otp-36`.
37. `otp-38` **clears all slots with %s + Backspace** (browser; gap)
    The native word delete clears a code without spaces. No test. A family: one line.
38. `otp-39` **keeps focus in place when backspace is canceled** (browser; gap)
    As `otp-9`: a consumer `preventDefault()` on keydown stops the native delete. No test.
39. `otp-40` **deletes the current character with Delete without moving focus** (browser; missing feature)
    The caret is always at the end, so Delete removes nothing.
40. `otp-41` **selects the previous slot value after backspacing into the first slot** (browser; missing feature)
    No slot selection.
41. `otp-42` **keeps focus in place when paste is canceled** (browser; missing feature)
    Ours handles every paste and ignores `defaultPrevented`.
42. `otp-43` **replaces values from the middle when pasting into a later slot** (browser; missing feature)
    A paste always replaces the whole value.
43. `otp-44` **marks each input as complete when all slots are filled** (browser; missing feature)
    Slots only have `data-active`; no complete, disabled or read-only attribute.
44. `otp-45` **adds disabled and readonly state attributes to each slot** (browser; missing feature)
    As `otp-44`.
45. `otp-46` **applies the Field label to every slot** (not applicable)
    One input. The Field label names that input (`otp-91`).
46. `otp-47` **applies a native label to every slot** (browser; gap)
    The input has the `inputId`, so `<label for>` names it. No test.
47. `otp-48` **keeps the shared label on the first slot even if an aria-label is provided** (not applicable)
    One input: there is no first slot with its own label or `aria-label`.
48. `otp-49` **warns when aria-label is provided on the first slot without an associated label** (not applicable)
    As `otp-48`.
49. `otp-50` **does not warn for a first-slot aria-label when a native label is associated** (not applicable)
    As `otp-48`.
50. `otp-51` **does not warn for a first-slot aria-label when Field.Label is associated** (not applicable)
    As `otp-48`.
51. `otp-52` **throws a descriptive error when rendered outside <OTPField.Root>** (browser; gap)
    Angular throws a NullInjectorError naming `BrnInputOtpToken`. No test.

## OTPFieldRoot.react17.test.tsx

1. `otp-53` **omits generated slot ids during SSR until the client fallback is assigned** (react-only: React 17 id fallback)

## OTPFieldRoot.test.tsx

1. `otp-54` **describeConformance in OTPFieldRoot.test.tsx** (react-only: ref type and render prop)
2. `otp-55` **hiddenInputSizeTests in OTPFieldRoot.test.tsx** (not applicable)
   Base UI sizes its hidden validation input; ours has no hidden input.

### value handling

1. `otp-56` **splits the default value across inputs** (browser; covered)
   brn-input-otp.spec.ts: "normalizes an external value".
2. `otp-57` **clamps an overlong default value to the rendered slot count** (browser; gap)
   `sanitizeValue` clamps a long `value` to `length`. No test.
3. `otp-58` **assigns slot indexes from render order when omitted** (browser; missing feature)
   `index` is a required input on each slot.
4. `otp-59` **supports grouped layouts without affecting slot counting** (browser; covered)
   hlm-input-otp.spec.ts: "renders typed characters in the slots". The helm test has two groups and a separator.
5. `otp-60` **updates the rendered value in controlled mode** (browser; gap)
   A new `value` input replaces the value. No test.

### value handling › prop: validationType › built-in filtering

1. `otp-61` **supports alphabetic values when set to `alpha** (browser; gap)
`slotPattern="[A-Za-z]"` does this. No test with letters only.
2. `otp-62` **supports typing alphabetic values when set to `alpha** (browser; gap)
As `otp-61`.
3. `otp-63` **supports alphanumeric values when set to `alphanumeric** (browser; covered)
brn-input-otp.spec.ts: "supports alphanumeric patterns". With `slotPattern`; ours has no `validationType`.
4. `otp-64` **applies single-character validation to each visible slot** (not applicable)
   One input; the pattern applies to each character of it (`otp-63`).

### value handling › prop: validationType › hidden validation input

1. `otp-65` **renders the hidden validation input with an alphanumeric pattern during SSR** (browser; missing feature)
   No native `pattern` (or `required`, `minlength`) attribute on the input.
2. `otp-66` **omits the hidden validation pattern when set to `none** (browser; missing feature)
As `otp-65`.
3. `otp-67` **allows a custom inputMode when validation is set to `none** (browser; covered)
   brn-input-otp.spec.ts: "supports text input mode".
4. `otp-68` **allows overriding the built-in inputMode when needed** (browser; covered)
   brn-input-otp.spec.ts: "renders input with correct attributes".

### value handling › prop: normalizeValue

1. `otp-69` **supports custom normalization when `validationType` is `none** (browser; missing feature)
`transformPaste` only runs on paste; typed text has no custom normalization.
2. `otp-70` **composes with built-in validation and advances focus** (browser; missing feature)
   As `otp-69`.
3. `otp-71` **composes built-in validation and custom normalization for pasted values** (browser; gap)
   `transformPaste` runs, then `slotPattern` filters. No test.
4. `otp-72` **composes built-in validation and custom normalization from a non-first slot** (browser; missing feature)
   A paste always replaces the whole value.

### value handling › prop: onValueChange

1. `otp-73` **fires `input-change` when typing** (browser; covered)
   brn-input-otp.spec.ts: "preserves the current value when length changes and applies it on the next edit". `valueChange` reports the new value; there is no reason.
2. `otp-74` **fires `input-clear` when clearing a slot by input** (browser; gap)
   Backspace reports the shorter value through `valueChange`. No test.

### value handling › prop: onValueInvalid

1. `otp-75` **fires when typing is normalized before the OTP value updates** (browser; missing feature)
   No event for rejected characters.
2. `otp-76` **fires when custom normalization removes characters** (browser; missing feature)
   As `otp-75`.
3. `otp-77` **fires when custom normalization removes characters after built-in validation** (browser; missing feature)
   As `otp-75`.
4. `otp-78` **fires when built-in validation removes characters before custom normalization expands the value** (browser; missing feature)
   As `otp-75`.
5. `otp-79` **fires when custom normalization removes all characters after built-in validation** (browser; missing feature)
   As `otp-75`.
6. `otp-80` **fires `input-paste` when pasted text is normalized before the OTP value updates** (browser; missing feature)
   As `otp-75`.
7. `otp-81` **fires `input-paste` when custom normalization removes characters after built-in validation** (browser; missing feature)
   As `otp-75`.

### value handling › prop: onValueComplete

1. `otp-82` **fires when typing completes the OTP** (browser; gap)
   `completed` fires. No test.
2. `otp-83` **fires `input-paste` when pasting completes the OTP** (browser; gap)
   As `otp-82`.
3. `otp-84` **fires `input-paste` when a complete paste replaces a complete OTP** (browser; missing feature)
   Reading: `completed` only fires when the value was incomplete before, so a complete paste over a complete code does not fire it.
4. `otp-85` **fires `input-paste` when pasting into a middle slot completes the OTP** (browser; missing feature)
   No paste into a middle slot and no cancellable paste.
5. `otp-86` **does not fire when a completion-making paste is canceled** (browser; missing feature)
   As `otp-85`.
6. `otp-87` **does not fire before the OTP becomes complete** (browser; gap)
   No test.
7. `otp-88` **does not fire later for a stale controlled completion attempt** (not applicable)
   No controlled mode: the `value` input seeds the value, typing changes it whether or not the parent writes it back.
8. `otp-89` **fires after an asynchronously accepted controlled completion** (not applicable)
   As `otp-88`.
9. `otp-90` **does not fire again when a controlled value changes from one complete value to another** (browser; gap)
   A new complete `value` input does not fire `completed`; `writeValue` from a form does. No test.

### Field

1. `otp-91` **associates Field.Label with the first slot** (browser; gap)
   `provideBrnLabelable` lets a Field label name the input. No test.
2. `otp-92` **applies the Field description to the group** (browser; covered)
   hlm-input-otp.spec.ts: "merges consumer and Field descriptions on the input". The description goes to the one input.
   Removed upstream in v1.10.0 by 95ec4b4 (#6421), which tokenizes the description ids; the same commit added otp-167 and otp-168.
3. `otp-93` **validates the latest value only after focus leaves the OTP field in onBlur mode** (browser; gap)
   Angular forms with `updateOn: 'blur'`; the input calls `onTouched` on blur. No test.
4. `otp-167` **combines external and Field descriptions in order without repeating IDs** (browser; gap)
   New upstream since c89b313.

### accessibility

1. `otp-94` **forwards root `aria-describedby` to the group** (browser; covered)
   hlm-input-otp.spec.ts: "forwards aria-describedby to the input without a Field". brn-input-otp.spec.ts: "applies a manual aria-describedby without a Field". To the input; ours has no group element.
2. `otp-95` **forwards root `aria-labelledby` to the group only** (browser; missing feature)
   `hlm-input-otp` does not forward `aria-labelledby` to the input.
3. `otp-168` **omits aria-describedby when there are no description IDs** (browser; gap)
   New upstream since c89b313.

### accessibility › prop: autoComplete

1. `otp-96` **applies the default autocomplete to the first slot only** (browser; gap)
   The input has `autocomplete="one-time-code"` by default. No test of the default.
2. `otp-97` **allows overriding the autocomplete attribute** (browser; covered)
   brn-input-otp.spec.ts: "renders input with correct attributes".

### prop: disabled

1. `otp-98` **disables every slot and prevents value changes** (browser; covered)
   brn-input-otp.spec.ts: "does not accept input when disabled".

### prop: readOnly

1. `otp-99` **marks every slot as readonly and prevents value changes** (browser; missing feature)
   No read-only state.
2. `otp-100` **tracks focus state when a readonly slot receives focus** (browser; missing feature)
   As `otp-99`.

### prop: mask › native masking

1. `otp-101` **renders password slot inputs when enabled** (browser; covered)
   brn-input-otp.spec.ts: "masks filled slots while keeping the raw value". hlm-input-otp.spec.ts: "masks filled slots and supports a custom mask character". Ours masks in the slots with `mask` and `maskChar`, not with `type="password"`.

### prop: mask › slot overrides

1. `otp-102` **allows overriding the input type on individual slots** (not applicable)
   One input.

### interactions › typing

1. `otp-103` **fills consecutive slots when typing multiple characters into the first input** (browser; covered)
   brn-input-otp.spec.ts: "displays characters in slots".
2. `otp-104` **replaces consecutive slots when typing multiple characters into a later input** (browser; missing feature)
   No editing of a later slot.

### interactions › pasting

1. `otp-105` **fills consecutive slots when pasting a code** (browser; covered)
   brn-input-otp.spec.ts: "displays pasted content in slots".

### interactions › external value changes

1. `otp-106` **moves focus to the first empty slot when a controlled value is $name while focused** (browser; gap)
   The active slot follows the value length. No test. A family: one line.
2. `otp-107` **keeps focus on the tab stop when leading slots unmount as the value is cleared** (not applicable)
   Slots do not take focus and do not unmount with the value.
3. `otp-108` **keeps focus on a slot that is still reachable after a controlled value shrinks** (not applicable)
   As `otp-107`.
4. `otp-109` **does not move focus into the field when the value is cleared while focus is outside** (browser; gap)
   Ours never moves focus on a value change. No test.
5. `otp-110` **accepts typing and Backspace after a controlled clear while focused** (browser; gap)
   No test.

### interactions › keyboard

1. `otp-111` **removes a character and moves focus to the previous slot with backspace** (browser; gap)
   As `otp-110`.
2. `otp-112` **does not fire `onValueChange` for Delete on an empty slot** (browser; gap)
   No native input event, so no `valueChange`. No test.
3. `otp-113` **does not fire `onValueChange` for Backspace on an already-empty first slot** (browser; gap)
   As `otp-112`.
4. `otp-114` **does not move focus later for a stale controlled change** (not applicable)
   No controlled mode (`otp-88`).
5. `otp-115` **moves focus after an asynchronously accepted controlled change** (not applicable)
   As `otp-114`.

### Form

1. `otp-116` **blocks form submission while the code is incomplete** (browser; missing feature)
   No native validation attribute, so an incomplete code does not block submission.
2. `otp-117` **allows form submission when the code is complete** (browser; gap)
   Nothing blocks submission. No test.
3. `otp-118` **renders the hidden validation input with the provided name** (browser; gap)
   The brain input takes a native `name` attribute; `hlm-input-otp` has no `name` input. No test.
4. `otp-119` **redirects hidden validation input focus to the first visible slot** (not applicable)
   No hidden input.
5. `otp-120` **accepts valid hidden-input autofill and moves focus to the first slot when autofill is cleared** (browser; gap)
   Autofill fills our input and runs through the same `input` handler. No test.
6. `otp-121` **handles password manager autofill through the hidden input** (browser; gap)
   As `otp-120`.
7. `otp-122` **composes validation and custom normalization during hidden input autofill** (browser; gap)
   As `otp-120`.
8. `otp-123` **ignores hidden-input autofill when $lockState inside Field** (browser; missing feature)
   No read-only state; disabled is the native one. A family: one line.
9. `otp-124` **ignores hidden-input autofill when $lockState outside Field** (browser; missing feature)
   As `otp-123`. A family: one line.

### Form › prop: autoSubmit

1. `otp-125` **does not auto-submit the owning form when the OTP becomes complete by default** (browser; gap)
   There is no auto-submit, so it never submits. No test.
2. `otp-126` **submits its own form when an unscoped control in another form mounts later** (browser; missing feature)
   No `autoSubmit`.
3. `otp-127` **submits the hidden input form when $name** (browser; missing feature)
   As `otp-126`. A family: one line.
4. `otp-128` **submits the completed named OTP value from the owning form when enabled** (browser; missing feature)
   As `otp-126`.
5. `otp-129` **keeps the completed value when the owning form has no requestSubmit method** (browser; missing feature)
   As `otp-126`.
6. `otp-130` **does not call flushSync inside a layout effect when auto-submitting a Base UI Form** (react-only: `flushSync` in a layout effect)
7. `otp-131` **blocks invalid Base UI Form auto-submit without calling flushSync inside a layout effect** (react-only: `flushSync` in a layout effect)
8. `otp-132` **keeps focus on the first invalid field when auto-submit is blocked** (browser; missing feature)
   No `autoSubmit`.
9. `otp-133` **does not submit the owning form before the OTP becomes complete when enabled** (browser; missing feature)
   As `otp-132`.

### Form › prop: form

1. `otp-134` **submits an associated external form when used with `autoSubmit** (browser; missing feature)
No `form`input and no`autoSubmit`.
2. `otp-135` **does not submit an ancestor form when the explicit form id is not a form** (browser; missing feature)
   As `otp-134`.

### Form › server-side rendering

1. `otp-136` **renders visible inputs with unique IDs** (browser; gap)
   The default `inputId` is unique. No server test.
2. `otp-137` **renders a hidden validation input with the provided length** (not applicable)
   No hidden input.

### [data-focused] without a blur event

1. `otp-138` **is removed when the focused field becomes disabled** (browser; missing feature)
   No `data-focused`. Reading: the active slot follows focus and blur events only.
2. `otp-139` **is removed when the focused field unmounts** (browser; missing feature)
   As `otp-138`.
3. `otp-140` **is kept when a previously focused slot unmounts after focus moves to a sibling** (not applicable)
   Slots do not take focus.
4. `otp-141` **is removed when the focused slot unmounts but its field remains** (not applicable)
   As `otp-140`.

### top level

1. `otp-142` **updates standalone filled and focused state on the root** (browser; missing feature)
   No `data-filled`, `data-focused` or `data-complete` on the root.
2. `otp-143` **sets `data-complete` when all slots are filled** (browser; missing feature)
   As `otp-142`.
3. `otp-144` **renders a fallback hidden input id when name is not provided** (not applicable)
   No hidden input.
4. `otp-145` **warns when length does not match the rendered input count** (browser; missing feature)
   No warnings.
5. `otp-146` **warns with singular input wording when one input is rendered** (browser; missing feature)
   As `otp-145`.
6. `otp-147` **warns when length is not a positive integer (%p)** (browser; missing feature)
   As `otp-145`. A family: one line.

## otp.test.ts

1. `otp-148` **removes whitespace from pasted values** (browser; missing feature)
   `transformPaste` defaults to the text as it is; whitespace is only dropped by a `slotPattern`.
2. `otp-149` **returns an empty string when stripping nullish values** (browser; gap)
   `sanitizeValue(null)` is empty. No test.
3. `otp-150` **normalizes, filters, and clamps numeric values** (browser; covered)
   brn-input-otp.spec.ts: "filters pasted characters". brn-input-otp.spec.ts: "handles paste with content longer than length". With `slotPattern="[0-9]"`.
4. `otp-151` **normalizes alphabetic values** (browser; gap)
   `slotPattern="[A-Za-z]"`. No test.
5. `otp-152` **normalizes alphanumeric values** (browser; covered)
   brn-input-otp.spec.ts: "supports alphanumeric patterns".
6. `otp-153` **returns an empty string for nullish input values** (browser; gap)
   `writeValue(null)` empties the value. No test.
7. `otp-154` **uses custom normalization when validationType is none** (browser; gap)
   `transformPaste` without `slotPattern`. No test.
8. `otp-155` **applies custom normalization after built-in validation** (browser; gap)
   Ours runs `transformPaste` first, then filters with `slotPattern` and clamps. No test.
9. `otp-156` **filters custom normalization output through built-in validation** (browser; gap)
   As `otp-155`.
10. `otp-157` **clamps values after custom normalization** (browser; gap)
    As `otp-155`.
11. `otp-158` **returns an empty string for negative lengths** (browser; missing feature)
    Reading: no guard for a negative length.
12. `otp-159` **replaces values from the middle of the OTP** (browser; missing feature)
    A paste always replaces the whole value.
13. `otp-160` **replaces values from the first slot** (browser; gap)
    A paste replaces the value from the first slot. No test with a value already there.
14. `otp-161` **replaces values at the last slot** (browser; missing feature)
    No replacing from a later slot.
15. `otp-162` **applies custom normalization when replacing OTP values** (browser; gap)
    `transformPaste` on a paste over a value. No test.
16. `otp-163` **preserves suffix characters when custom normalization removes part of a middle replacement** (browser; missing feature)
    No edits away from the end of the value.
17. `otp-164` **removes a character from the first slot** (browser; missing feature)
    As `otp-163`.
18. `otp-165` **removes a character from the last slot** (browser; gap)
    Backspace removes the last character. No test.
19. `otp-166` **leaves the value unchanged when removing an out-of-bounds index** (not applicable)
    No index-based removal.

# ng-primitives input OTP tests

## input-otp-component.test.ts

### InputOtp (reusable component) — standalone

1. `ngotp-1` **renders the configured number of slots** (browser; covered)
   brn-input-otp.spec.ts: "renders with correct number of slots". brn-input-otp.spec.ts: "creates correct number of slots for different lengths".
2. `ngotp-2` **forwards the aria-label onto the hidden input** (browser; missing feature)
   `hlm-input-otp` has no `aria-label` input for its inner input; on the brain input it is a native attribute.
3. `ngotp-3` **derives maxlength from the length input** (browser; missing feature)
   No `maxlength` attribute.
4. `ngotp-4` **defaults inputmode to numeric** (browser; covered)
   brn-input-otp.spec.ts: "renders with default input mode numeric".
5. `ngotp-5` **spreads a typed value across the slots** (browser; covered)
   brn-input-otp.spec.ts: "displays characters in slots".
6. `ngotp-6` **reflects the disabled input onto the hidden input** (browser; covered)
   brn-input-otp.spec.ts: "disables input when disabled prop is true".
7. `ngotp-7` **does not accept typing while disabled** (browser; covered)
   brn-input-otp.spec.ts: "does not accept input when disabled".
8. `ngotp-8` **shows a placeholder in empty slots** (browser; missing feature)
   No placeholder.

## input-otp-forms.test.ts

### InputOtp (reusable component) — template-driven forms

1. `ngotp-9` **reflects the initial [(ngModel)] value across the slots** (browser; gap)
   The root is a ControlValueAccessor. No test.
2. `ngotp-10` **binds with [(ngModel)] two-way on typing** (browser; gap)
   As `ngotp-9`.

### InputOtp (reusable component) — reactive forms

1. `ngotp-11` **reflects the initial form control value** (browser; gap)
   As `ngotp-9`.
2. `ngotp-12` **updates the form control on typing and the DOM on setValue** (browser; gap)
   The helm test covers typing into the form, not `setValue` back into the slots.
3. `ngotp-13` **reflects the disabled state from the form control** (browser; gap)
   `setDisabledState` disables the input. No test.
4. `ngotp-14` **does not accept typing while the form control is disabled** (browser; gap)
   As `ngotp-13`.
5. `ngotp-15` **marks the control as touched once the OTP is complete** (not applicable)
   Ours marks the control touched on blur, the Angular default, not on completion.
6. `ngotp-16` **clears the slots when the control is reset** (browser; gap)
   `writeValue(null)` empties the value and does not call `onChange`. No test.
7. `ngotp-17` **does not loop writeValue back through onChange (regression)** (browser; gap)
   As `ngotp-16`.

## input-otp-primitive.test.ts

### NgpInputOtp › roles & attributes

1. `ngotp-18` **renders the container, hidden input, and slots** (browser; covered)
   hlm-input-otp.spec.ts: "renders a hidden input and six slots".
2. `ngotp-19` **exposes autocomplete="one-time-code" on the hidden input** (browser; gap)
   No test of the default autocomplete.
3. `ngotp-20` **gives every slot role="presentation"** (browser; missing feature)
   Slots have no role.
4. `ngotp-21` **auto-assigns slot indices in registration order** (browser; missing feature)
   `index` is required.
5. `ngotp-22` **derives maxlength from the number of slots** (browser; missing feature)
   No `maxlength` or `pattern` attribute.
6. `ngotp-23` **derives a different maxlength for a different slot count** (browser; missing feature)
   As `ngotp-22`.
7. `ngotp-24` **reflects the pattern attribute onto the input** (browser; missing feature)
   As `ngotp-22`.
8. `ngotp-25` **reflects the input mode onto the input** (browser; covered)
   brn-input-otp.spec.ts: "supports tel input mode". brn-input-otp.spec.ts: "supports numeric input mode".
9. `ngotp-26` **defaults the input mode to text** (not applicable)
   Ours defaults to `numeric` on purpose (`ngotp-4`).

### NgpInputOtp › initial value

1. `ngotp-27` **spreads the initial value across the slots** (browser; covered)
   brn-input-otp.spec.ts: "normalizes an external value".
2. `ngotp-28` **renders empty slots for an empty value** (browser; covered)
   brn-input-otp.spec.ts: "renders empty slots correctly".
3. `ngotp-29` **only displays as many characters as there are slots** (browser; gap)
   Only rendered slots show characters. No test.
4. `ngotp-30` **marks filled slots with data-filled** (browser; missing feature)
   No `data-filled`.

### NgpInputOtp › typing / entry

1. `ngotp-31` **distributes typed characters across the slots** (browser; covered)
   brn-input-otp.spec.ts: "renders partially filled slots correctly".
2. `ngotp-32` **marks slots as filled as characters are entered** (browser; missing feature)
   No `data-filled`.
3. `ngotp-33` **rejects characters that do not match the pattern** (browser; covered)
   brn-input-otp.spec.ts: "filters characters that do not match the pattern". hlm-input-otp.spec.ts: "filters characters using the slotPattern input".
4. `ngotp-34` **caps typed input at the number of slots** (not applicable)
   Ours replaces the last character when the code is full, on purpose (`ng-otp-1`), instead of dropping the new one.
5. `ngotp-35` **types through the real input via the keyboard** (browser; covered)
   brn-input-otp.spec.ts: "accepts typed input up to length".

### NgpInputOtp › paste

1. `ngotp-36` **fills every slot from a full pasted code** (browser; covered)
   brn-input-otp.spec.ts: "displays pasted content in slots". brn-input-otp.spec.ts: "handles paste with exact length".
2. `ngotp-37` **accepts a partial pasted code** (browser; covered)
   brn-input-otp.spec.ts: "handles paste with content shorter than length".
3. `ngotp-38` **strips pattern-violating characters from the paste** (browser; covered)
   brn-input-otp.spec.ts: "filters pasted characters".
4. `ngotp-39` **caps a pasted code longer than the slots** (browser; covered)
   brn-input-otp.spec.ts: "handles paste with content longer than length".
5. `ngotp-40` **applies a custom paste transformer before validation** (browser; gap)
   `transformPaste`. No test.

### NgpInputOtp › backspace / delete

1. `ngotp-41` **shortens the value and moves the active slot backwards** (browser; gap)
   No test.
2. `ngotp-42` **clears back to empty** (browser; gap)
   As `ngotp-41`.

### NgpInputOtp › focus, selection & navigation

1. `ngotp-43` **activates the first slot on focus** (browser; covered)
   brn-input-otp.spec.ts: "marks active slot correctly".
2. `ngotp-44` **shows a caret in the empty focused slot** (browser; covered)
   brn-input-otp.spec.ts: "shows fake caret only in current slot".
3. `ngotp-45` **advances the active/caret slot as characters are entered** (browser; covered)
   brn-input-otp.spec.ts: "moves caret as user types".
4. `ngotp-46` **keeps the last slot active (no caret) once the code is complete** (browser; covered)
   brn-input-otp.spec.ts: "shows caret in last slot when complete". brn-input-otp.spec.ts: "does not show caret when input is complete".
5. `ngotp-47` **removes the active state on blur** (browser; gap)
   The focus test checks the input, not the slots.
6. `ngotp-48` **focuses the input when a slot is clicked** (browser; gap)
   The input covers the root, so a press on a slot lands on it. No test.

### NgpInputOtp › placeholder

1. `ngotp-49` **shows the placeholder in empty slots and flags them** (browser; missing feature)
   No placeholder.
2. `ngotp-50` **does not show the placeholder in filled slots** (browser; missing feature)
   As `ngotp-49`.

### NgpInputOtp › disabled

1. `ngotp-51` **reflects the disabled attribute onto the input** (browser; covered)
   brn-input-otp.spec.ts: "disables input when disabled prop is true".
2. `ngotp-52` **ignores typing while disabled** (browser; covered)
   brn-input-otp.spec.ts: "does not accept input when disabled".
3. `ngotp-53` **ignores paste while disabled** (browser; gap)
   A disabled input takes no paste and no focus. No test.
4. `ngotp-54` **does not focus the input when a slot is clicked while disabled** (browser; gap)
   As `ngotp-53`.

### NgpInputOtp › directive API

1. `ngotp-55` **focuses the hidden input via the input directive focus()** (browser; covered)
   brn-input-otp.spec.ts: "autofocus input". `autofocus` calls `focus()` on the root, which focuses the input.
2. `ngotp-56` **emits valueChange as the value changes** (browser; covered)
   brn-input-otp.spec.ts: "preserves the current value when length changes and applies it on the next edit".
3. `ngotp-57` **emits complete only once the OTP is fully entered** (browser; gap)
   `completed`. No test.
4. `ngotp-58` **does not re-emit valueChange when the value is unchanged** (browser; missing feature)
   Reading: every `input` event emits `valueChange`, also when a rejected character leaves the value as it was.

### NgpInputOtp › state observables

1. `ngotp-59` **emits state.valueChange as the value changes** (not applicable)
   The ng-primitives state object; ours has outputs (`ngotp-56` to `ngotp-58`).
2. `ngotp-60` **does not emit state.valueChange when the value is unchanged** (not applicable)
   As `ngotp-59`.
3. `ngotp-61` **emits state.complete only once the OTP reaches maxLength** (not applicable)
   As `ngotp-59`.
4. `ngotp-62` **does not emit state.complete when a complete value is shortened** (browser; gap)
   `completed` needs a complete new value. No test.

### NgpInputOtp › programmatic value updates

1. `ngotp-63` **updates the slots when the bound value changes** (browser; gap)
   A new `value` input updates the slots and the input. No test.
2. `ngotp-64` **keeps the hidden input value in sync after a programmatic change** (browser; gap)
   As `ngotp-63`.

### NgpInputOtp › interaction data attributes

1. `ngotp-65` **toggles data-hover on mouse enter/leave** (browser; missing feature)
   No `data-hover` or `data-press`.
2. `ngotp-66` **toggles data-press on pointer down/up** (browser; missing feature)
   As `ngotp-65`.

### NgpInputOtp › slot registration lifecycle

1. `ngotp-67` **updates maxlength and re-indexes when a slot is removed** (browser; missing feature)
   No `maxlength` and no automatic slot index.

## input-otp-reset.test.ts

### NgpInputOtp reset

1. `ngotp-68` **should start from an empty input after a typed code is cleared through the binding** (browser; gap)
   No test.

## input-otp-signal-forms.test.ts

### InputOtp (reusable component) — signal forms

1. `ngotp-69` **reflects the initial field value** (browser; gap)
   Signal forms reach the root through the ControlValueAccessor interop. No test.
2. `ngotp-70` **updates the model on typing and the DOM on a model change** (browser; gap)
   As `ngotp-69`.
3. `ngotp-71` **reflects the disabled state from the field** (browser; gap)
   As `ngotp-69`.
4. `ngotp-72` **does not accept typing while the field is disabled** (browser; gap)
   As `ngotp-69`.
5. `ngotp-73` **marks the field as touched once the OTP is complete** (browser; gap)
   As `ngotp-69`.
6. `ngotp-74` **clears the slots when the model is cleared** (browser; gap)
   As `ngotp-69`.
7. `ngotp-75` **reports validation errors from the field** (browser; gap)
   As `ngotp-69`.

# input-otp library tests

The Playwright tests of the input-otp library 1.5.0 (`apps/playground/src/tests`), file by file. Each runs a playground page in a browser. The `test.skip(process.env.CI === true, …)` call in `base.selections.spec.ts` only skips its block in CI; it is not a test and has no id.

## apps/playground/src/tests/base.delete-word.spec.ts

### Backspace

1. `iotp-1` **should backspace previous word (even if there is not a selected character)** (browser; gap)
   Reading: the OTP is one native input and BrnInputOtpInput.onInputChange syncs whatever the browser deleted, so Ctrl+Backspace word delete should work. No test.
2. `iotp-2` **should backspace selected char** (browser; gap)
   Reading: deleting a native selection in the single input is picked up by onInputChange. No test of deleting a selected middle character.

### Delete

3. `iotp-3` **should forward-delete character when pressing delete** (browser; missing feature)
   No slot selection: when the code is full, input-otp selects the last slot so Delete removes it; ours leaves a collapsed caret at the end, so Delete does nothing.

## apps/playground/src/tests/base.props.spec.ts

### Props tests

4. `iotp-4` **should receive props accordingly** (browser; gap)
   Partly covered: libs/brain/input-otp/src/lib/brn-input-otp.spec.ts: "disables input when disabled prop is true [ngotp-6, ngotp-51]" and "renders input with correct attributes [otp-68, otp-97]" (id, inputMode). Reading: no maxlength attribute is set from length; name, pattern and container class are not tested.

## apps/playground/src/tests/base.render.spec.ts

### Base tests - Render

5. `iotp-5` **should expose focus flags** (browser; gap)
   Reading: focus is the protected _focused signal, shown only through slot data-active. libs/brain/input-otp/src/lib/brn-input-otp.spec.ts: "marks active slot correctly [otp-6, ngotp-43]" proves the focus side; no test that blur clears it.
6. `iotp-6` **should expose hover flags** (browser; missing feature)
   No hover state: BrnInputOtp tracks focus only, there is no isHovering flag or data attribute.

## apps/playground/src/tests/base.selections.spec.ts

### Base tests - Selections

7. `iotp-7` **should replace selected char if another is pressed** (browser; missing feature)
   No slot selection or replace-in-place: ArrowLeft then typing inserts a character instead of replacing the selected slot.
8. `iotp-8` **should replace last char if another one is pressed** (browser; covered)
   libs/brain/input-otp/src/lib/brn-input-otp.spec.ts: "enforces length [ng-otp-1]". Typing past the length keeps replacing the last character.
9. `iotp-9` **should move slot selection with arrow keys when input is full** (browser; missing feature)
   No slot selection mirror (mss/mse) and no arrow-key slot navigation; the caret is always after the last character.
10. `iotp-10` **should select previous slot when pressing arrow left in insert mode** (browser; missing feature)
    No insert/replace modes or arrow-key slot selection.

### Base tests - Shift Selections

11. `iotp-11` **should replace multi-selected chars if another is pressed** (browser; missing feature)
    No multi-slot selection with Shift+Arrow and replacement. Upstream skips this test in CI (test.skip when CI is true).

## apps/playground/src/tests/base.slot.spec.ts

### Base tests - Slots

12. `iotp-12` **should expose the slot value** (browser; covered)
    libs/brain/input-otp/src/lib/brn-input-otp.spec.ts: "displays characters in slots [otp-103, ngotp-5]".

## apps/playground/src/tests/base.typing.spec.ts

### Base tests - Typing

13. `iotp-13` **should start as empty value** (browser; covered)
    libs/brain/input-otp/src/lib/brn-input-otp.spec.ts: "starts empty".
14. `iotp-14` **should change the input value** (browser; covered)
    libs/brain/input-otp/src/lib/brn-input-otp.spec.ts: "accepts typed input up to length [ngotp-35]".
15. `iotp-15` **should prevent typing greater than max length** (browser; covered)
    libs/brain/input-otp/src/lib/brn-input-otp.spec.ts: "replaces last character when exceeding length [ng-otp-1]".

## apps/playground/src/tests/pwm-space.spec.ts

### Password manager badge space

16. `iotp-16` **pushes the badge when the gutter fits** (browser; missing feature)
    No password manager badge detection or input widening (pushPasswordManagerStrategy).
17. `iotp-17` **does not push inside a constrained scroll container** (browser; missing feature)
    No password manager badge handling at all, so no constrained-container check.

## apps/playground/src/tests/with-autofocus.spec.ts

### With autofocus tests

18. `iotp-18` **should autofocus** (browser; covered)
    libs/brain/input-otp/src/lib/brn-input-otp.spec.ts: "autofocus input [ngotp-55, ng-otp-6]".

## apps/playground/src/tests/with-on-complete.spec.ts

### With on complete tests

19. `iotp-19` **should change the input value** (browser; gap)
    Reading: BrnInputOtp emits `completed` when the value reaches length (hlm forwards it). No test of the completed output.

# Our own traces

## Angular-specific

1. `ng-otp-1` **typing on a full code replaces the last character** (browser; covered)
   brn-input-otp.spec.ts: "enforces length". brn-input-otp.spec.ts: "replaces last character when exceeding length".
2. `ng-otp-2` **keeps the value when length or slotPattern changes, and applies them on the next edit** (browser; covered)
   brn-input-otp.spec.ts: "preserves the current value when length changes and applies it on the next edit". brn-input-otp.spec.ts: "preserves the current value when slotPattern changes and applies it on the next edit".
3. `ng-otp-3` **works on an input of type number, which has no selection range** (browser; covered)
   brn-input-otp.spec.ts: "does not call setSelectionRange on unsupported input types".
4. `ng-otp-4` **forceInvalid sets aria-invalid on the input and marks the slots** (browser; covered)
   brn-input-otp.spec.ts: "reflects forceInvalid as aria-invalid on the input". hlm-input-otp.spec.ts: "applies forceInvalid to the input and slots". hlm-input-otp.spec.ts: "keeps slot level forceInvalid working".
5. `ng-otp-5` **aria-invalid on the input follows the error state matcher and can be overridden; the host never has it** (browser; covered)
   hlm-input-otp.spec.ts: "announces invalidity on the input only when the error state matcher reports it". hlm-input-otp.spec.ts: "lets consumers override aria-invalid on the input". brn-input-otp.spec.ts: "lets the input override aria-invalid".
6. `ng-otp-6` **autofocus focuses the input after the first render, and only when set** (browser; covered)
   brn-input-otp.spec.ts: "autofocus input". brn-input-otp.spec.ts: "input should not be autofocused if not explicitly requested".
7. `ng-otp-7` **the root works as the `brn-input-otp` element** (browser; covered)
   brn-input-otp.spec.ts: "supports the brn-input-otp element selector".
8. `ng-otp-8` **the helm input merges custom classes with its defaults** (browser; covered)
   hlm-input-otp.spec.ts: "applies the default input classes and merges custom classes".
9. `ng-otp-9` **mask shows maskChar in filled slots only** (browser; covered)
   hlm-input-otp.spec.ts: "masks filled slots and supports a custom mask character". brn-input-otp.spec.ts: "supports a custom mask character". brn-input-otp.spec.ts: "does not mask empty slots".
10. `ng-otp-10` **a reactive form control on the helm root receives the typed code** (browser; covered)
    hlm-input-otp.spec.ts: "supports reactive forms on the hlm root".
11. `ng-otp-11` **renders and fills any number of slots** (browser; covered)
    brn-input-otp.spec.ts: "creates correct number of slots for different lengths". brn-input-otp.spec.ts: "works with 4 digits". brn-input-otp.spec.ts: "works with 8 digits".

## 1.x

Every 1.x test of the input OTP, once, under its spec file, with its title word for word. The input OTP is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/input-otp/src/lib/brn-input-otp.spec.ts

1. `old-otp-1` **supports the brn-input-otp element selector** (browser)
2. `old-otp-2` **renders with correct number of slots** (browser)
3. `old-otp-3` **renders input with correct attributes** (browser)
4. `old-otp-4` **renders with default input mode numeric** (browser)
5. `old-otp-5` **starts empty** (browser)
6. `old-otp-6` **accepts typed input up to length** (browser)
7. `old-otp-7` **displays characters in slots** (browser)
8. `old-otp-8` **enforces length** (browser)
9. `old-otp-9` **replaces last character when exceeding length** (browser)
10. `old-otp-10` **moves caret as user types** (browser)
11. `old-otp-11` **shows caret in last slot when complete** (browser)
12. `old-otp-12` **masks filled slots while keeping the raw value** (browser)
13. `old-otp-13` **supports a custom mask character** (browser)
14. `old-otp-14` **does not mask empty slots** (browser)
15. `old-otp-15` **filters characters that do not match the pattern** (browser)
16. `old-otp-16` **filters pasted characters** (browser)
17. `old-otp-17` **normalizes an external value** (browser)
18. `old-otp-18` **supports alphanumeric patterns** (browser)
19. `old-otp-19` **does not call setSelectionRange on unsupported input types** (browser)
20. `old-otp-20` **preserves the current value when length changes and applies it on the next edit** (browser)
21. `old-otp-21` **preserves the current value when slotPattern changes and applies it on the next edit** (browser)
22. `old-otp-22` **handles paste with exact length** (browser)
23. `old-otp-23` **handles paste with content longer than length** (browser)
24. `old-otp-24` **handles paste with content shorter than length** (browser)
25. `old-otp-25` **displays pasted content in slots** (browser)
26. `old-otp-26` **reflects forceInvalid as aria-invalid on the input** (browser)
27. `old-otp-27` **lets the input override aria-invalid** (browser)
28. `old-otp-28` **applies a manual aria-describedby without a Field** (browser)
29. `old-otp-29` **disables input when disabled prop is true** (browser)
30. `old-otp-30` **does not accept input when disabled** (browser)
31. `old-otp-31` **autofocus input** (browser)
32. `old-otp-32` **input should not be autofocused if not explicitly requested** (browser)
33. `old-otp-33` **applies focus state when focused** (browser)
34. `old-otp-34` **removes focus state on blur** (browser)
35. `old-otp-35` **marks active slot correctly** (browser)
36. `old-otp-36` **shows fake caret only in current slot** (browser)
37. `old-otp-37` **does not show caret when input is complete** (browser)
38. `old-otp-38` **renders empty slots correctly** (browser)
39. `old-otp-39` **renders partially filled slots correctly** (browser)
40. `old-otp-40` **supports numeric input mode** (browser)
41. `old-otp-41` **supports text input mode** (browser)
42. `old-otp-42` **supports tel input mode** (browser)
43. `old-otp-43` **works with 4 digits** (browser)
44. `old-otp-44` **works with 8 digits** (browser)
45. `old-otp-45` **creates correct number of slots for different lengths** (browser)

### libs/helm/input-otp/src/lib/hlm-input-otp.spec.ts

1. `old-otp-46` **renders a hidden input and six slots** (browser)
2. `old-otp-47` **renders typed characters in the slots** (browser)
3. `old-otp-48` **applies the default input classes and merges custom classes** (browser)
4. `old-otp-49` **masks filled slots and supports a custom mask character** (browser)
5. `old-otp-50` **filters characters using the slotPattern input** (browser)
6. `old-otp-51` **supports reactive forms on the hlm root** (browser)
7. `old-otp-52` **announces invalidity on the input only when the error state matcher reports it** (browser)
8. `old-otp-53` **applies forceInvalid to the input and slots** (browser)
9. `old-otp-54` **lets consumers override aria-invalid on the input** (browser)
10. `old-otp-55` **forwards aria-describedby to the input without a Field** (browser)
11. `old-otp-56` **keeps slot level forceInvalid working** (browser)
12. `old-otp-57` **merges consumer and Field descriptions on the input** (browser)
