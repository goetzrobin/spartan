# Re-pin the Base UI parity traces to v1.10.0

Base UI released v1.10.0 on 2026-12-18 (tag `v1.10.0`, commit `37df60d`; `2b0aad6` is the annotated tag object). Every Base UI trace file
in `libs/brain/*/parity` names the upstream commit it was taken from. This plan moves them to the
release tag, so a trace's id points at a test that exists in a released Base UI.

## Where we are

| Pin                    | Trace files                                                                               | Commits behind `v1.10.0` |
| ---------------------- | ----------------------------------------------------------------------------------------- | ------------------------ |
| `c89b313` (2026-12-04) | 49 trace files on main (52 on the head of PR 139), every Base UI inventory except popover | 60                       |
| `315eba7` (2026-12-04) | `popover-next/parity/popover-traces.md`                                                   | 155                      |

The release notes compare against v1.9.0. Most of their items landed before `c89b313`, so they are
already in our inventories. The work below is only the delta from each pin to the tag.

Upstream test titles between `c89b313` and `v1.10.0`, counted per component directory: a title
that is only moved inside a file is not counted.

| Base UI directory                           | Added                  | Removed | Our trace file                                              | Open PR that owns the file |
| ------------------------------------------- | ---------------------- | ------- | ----------------------------------------------------------- | -------------------------- |
| `select`                                    | 9                      | 1       | `select/parity/select-traces.md` (select-next adds its own) | 134                        |
| `menu`                                      | 7                      | 1       | `menu-next/parity/menu-traces.md`                           | 133                        |
| `context-menu`                              | 1                      | 0       | `context-menu-next/parity/context-menu-traces.md`           | 133                        |
| `menubar`                                   | 0                      | 1       | `menubar-next/parity/menubar-traces.md`                     | 133                        |
| `popover`                                   | 6 (+35 from `315eba7`) | 4       | `popover-next/parity/popover-traces.md`                     | 133                        |
| `tooltip`                                   | 6                      | 1       | `tooltip-next/parity/tooltip-traces.md`                     | 133                        |
| `dialog`                                    | 3                      | 2       | `dialog-next/parity/dialog-traces.md`                       | 133                        |
| `navigation-menu`                           | 4                      | 0       | `navigation-menu-next/parity/navigation-menu-traces.md`     | 133                        |
| `toast`                                     | 6                      | 0       | `toast-next/parity/toast-traces.md`                         | 139                        |
| `drawer`                                    | 2                      | 1       | `drawer-next/parity/drawer-traces.md`                       | 136                        |
| `otp-field`                                 | 2                      | 1       | `input-otp/parity/input-otp-traces.md`                      | 137                        |
| `scroll-area`                               | 1                      | 0       | `scroll-area-next/parity/scroll-area-traces.md`             | 135                        |
| `checkbox`                                  | 3                      | 0       | `checkbox-next`, `checkbox`                                 | none                       |
| `checkbox-group`                            | 27                     | 1       | `checkbox-next` (group)                                     | none                       |
| `combobox`                                  | 9                      | 1       | `combobox/parity/combobox-traces.md`                        | none                       |
| `autocomplete`                              | 4                      | 3       | `autocomplete/parity/autocomplete-traces.md`                | none                       |
| `internals` (composite, anchor positioning) | 2                      | 0       | `composite-next`, `popover-next`                            | 133                        |
| `utils` (shared popup tests)                | 24                     | 155     | see "Moved suites"                                          | 133                        |
| `number-field`, `merge-props`               | 24                     | 2       | none (no -next library)                                     | none                       |
| `listbox` (new, preview)                    | 143                    | 0       | none (no -next library)                                     | none                       |
| `password-field` (new, preview)             | 0                      | 0       | none                                                        | none                       |

`slider`, `accordion`, `collapsible`, `tabs`, `switch`, `progress`, `meter`, `toolbar`,
`alert-dialog`, `preview-card` and `fieldset` gained or lost no test title in the range; their
re-pin is the header line only.

## Moved suites

Base UI #6488 moved the shared popup tests out of `utils/popups` into conformance suites in
`packages/react/test`:

- deleted: `utils/popups/focus/FloatingFocusManager.test.tsx`,
  `utils/popups/interactions/useDismiss.test.tsx`, `utils/popups/portal/FloatingPortal.test.tsx`,
  `utils/popups/delay-group/FloatingDelayGroup.test.tsx`, `test/floating-ui-tests/Popover.tsx`,
  `test/popupFocusPropsTests.tsx`;
- added: `test/popupDismissConformanceTests.tsx` (22 tests), `test/popupFocusConformanceTests.tsx`
  (26), `test/portalConformanceTests.tsx` (14).

Trace files that name a deleted suite and must move each of those traces to the conformance test
that replaced it (same id, new source line; a test with no successor is marked as removed upstream,
never deleted from the file):

- `FloatingFocusManager`: menu-next, popover-next
- `useDismiss`: dialog-next, tooltip-next
- `FloatingPortal`: dialog-next, popover-next
- `popupFocusPropsTests`: dialog-next, popover-next, select

Trace files that cite a changed shared suite and need a re-read of the cited tests:
`popupConformanceTests` (alert-dialog-next, combobox, dialog-next, hover-card-next, menu-next,
popover-next, select, tooltip-next), `positionerConformanceTests` (combobox, hover-card-next,
menu-next, popover-next, select, tooltip-next), `viewportConformanceTests` (hover-card-next,
menu-next, popover-next, tooltip-next).

## Rules for the re-pin

These follow AGENTS.md and the parity README; nothing here loosens them.

1. A new upstream test gets the next free id in its file and a status. It starts as `gap` or
   `missing feature` unless a test of the rewrite already proves it, in which case that test gets
   the id as a tag. No new trace is `not applicable` or `react-only` without the owner's written
   OK in the PR, and the same holds for any trace whose status moves out of the total.
2. An upstream test that was removed keeps its id and line, marked as removed upstream with the
   commit that removed it. Ids are never reused.
3. A test that moved keeps its id; only the source changes.
4. Done counts may go down (a moved test whose successor asserts more) or up (a new test already
   covered). Baselines follow the real count with `pnpm parity --update`; a lower baseline needs no
   approval, a higher one must be backed by tagged tests.
5. The header line of every Base UI inventory changes to `commit 37df60d (v1.10.0)`.
6. `pnpm parity --all --check` and `pnpm parity --map --check` pass at the end.

## Order of work

The trace files of 133-139 are on goetzrobin's open branches. Editing them on main would conflict
with that stack, so the work splits by owner:

1. **Now, on this branch from main** (files no open PR changes): checkbox-next and the 1.x
   inventories (checkbox, combobox, autocomplete). One commit per library: the moved-suite
   pointers, the new traces from the appendix, the header, the baseline. tooltip-next, dialog-next,
   alert-dialog-next and hover-card-next were re-pinned here first, then again on 133 with other
   ids; the 133 version lists every test this one did and more, so those four stay with 133.
2. **Hand-off to the stack**: tooltip-next, dialog-next, alert-dialog-next, hover-card-next,
   popover-next (largest: 35 + 6 new tests since `315eba7`, two moved
   suites), menu-next, context-menu-next, menubar-next, select-next, toast-next, drawer-next,
   input-otp, scroll-area-next, navigation-menu-next (133 changes its traces) and the 1.x select
   inventory (134 rewrites it). Each gets the matching section of the appendix as a checklist for
   the owning PR. Nothing is pushed to those branches from here.
3. **Behaviour to check first**, because an open review finding already touches it:
   - toast #6352 (restore focus after closing a toast with the pointer) against the toast focus
     findings on 139;
   - menu #5957 (arrow-key open and close are instant) against the inherited-instant work on 133;
   - menu and select #6064 (press released inside a shadow root) against 133's shadow-root focus
     fix;
   - select #6491 (shift-Tab out of a closing popup sends focus to the trigger) on 134;
   - drawer #6559 (fractional and reversed horizontal scroll edges) and #6545 on 136;
   - OTP field #5969 (focus the first empty slot when the value shrinks from outside) on 137;
   - slider #6000 (edge-aligned thumbs re-measure after resize) against 138's pre-hydration
     thumbs (no test title changed, but the behaviour did).
4. **Out of scope**: Listbox and Password Field are previews with no -next library. Number Field
   has no -next library. They get no inventory until one exists.

## Appendix: upstream test titles from `c89b313` to `v1.10.0`

Generated with `git diff c89b313 v1.10.0` over `packages/react/src/**/*.test.ts(x)` and
`packages/react/test`, Listbox and Password Field left out. A title in both lists of a file moved
inside it and is left out. Popover's extra 35 tests from `315eba7..c89b313` are not listed; take
them from `git diff 315eba7 c89b313 -- packages/react/src/popover`.

### `src/autocomplete/root/AutocompleteRoot.test.tsx` (M)

- added: does not fill the input with the highlighted item on an Enter that commits IME text
- added: applies hidden-input autofill to the popup input value
- added: ignores hidden-input autofill when the visible input owns the form value
- added: resets a keyboard highlight when typing restarts autoHighlight under the same trimmed query
- removed: should handle browser autofill
- removed: ignores hidden-input autofill when readOnly
- removed: ignores hidden-input autofill when disabled

### `src/checkbox-group/CheckboxGroup.test.tsx` (M)

- added: [data-dirty] is removed when the parent checkbox returns to the initial value

### `src/checkbox-group/useCheckboxGroupParent.test.tsx` (M)

- added: returns to the mixed value in its original order
- added: does not remember a child change the group cancels
- added: keeps it checked when it was disabled after checking all
- added: keeps it unchecked when it was disabled after unchecking all
- added: returns to the mixed value around it
- added: checks every child once a child is enabled after checking all from an empty group
- added: checks every remaining child after unchecking all and the list shrinks
- added: checks every child after unchecking all and the list grows
- added: unchecks every child once a disabled checked child is enabled after checking all
- added: cycles an uncontrolled group through all, none and the mixed value
- added: checks every child after a child is checked and unchecked following a full cycle
- added: returns to the mixed value after a child change is canceled
- added: unchecks every child after all of them were checked from outside
- added: keeps the cycle when the same values are set from outside in another order
- added: returns to the second of two mixed values set from outside
- added: keeps a disabled child checked from outside while toggling the others
- added: checks every child once a child is enabled after checking all around a disabled checked one
- added: does not return to a mixed value that was cleared from outside
- added: treats an outside value after a canceled change as a new mixed value
- added: treats an outside value after an ignored change as a new mixed value
- added: keeps the mixed value when a forced indeterminate change is canceled
- added: keeps the cycle when a change is landed synchronously
- added: keeps the cycle when the handler filters the value
- added: keeps a child change that lands after the parent was clicked
- added: returns to a mixed value set from outside while changes are deferred
- added: keeps the cycle when a derived value rerenders before a deferred change lands
- removed: does not pollute the parent snapshot when the group cancels a child change

### `src/checkbox/root/CheckboxRoot.test.tsx` (M)

- added: returns to the mixed value once no longer forced after a full cycle
- added: checks every child while forced indeterminate after a full cycle
- added: keeps the cycle when forced indeterminate while already mixed

### `src/combobox/chip/ComboboxChip.test.tsx` (M)

- added: has data-readonly only while the combobox is readOnly
- added: does not set aria-readonly on the chip when readOnly
- removed: should render aria-readonly attribute when readOnly

### `src/combobox/input-group/ComboboxInputGroup.test.tsx` (M)

- added: focuses the input and opens when pressing a non-interactive child inside a tabbable ancestor

### `src/combobox/root/ComboboxRoot.test.tsx` (M)

- added: closes a modal popup when Tab moves focus on from the input outside it
- added: selects the item highlighted by opening with ArrowUp after it moves
- added: shows all options on reopen after selecting an object item whose label has surrounding spaces
- added: highlights the first item when ArrowDown reopens the popup
- added: selects the first enabled item after Enter closes and ArrowDown reopens the popup

### `src/combobox/root/utils/index.test.ts` (M)

- added: shows all items when the query matches a selected label with surrounding spaces

### `src/context-menu/trigger/ContextMenuTrigger.test.tsx` (M)

- added: opens on ArrowDown on its trigger

### `src/dialog/popup/DialogPopup.test.tsx` (M)

- added: restores it when focus returns without a related target
- added: keeps it when focus leaves without a related target
- added: focuses the popup and keeps focus on it on Tab when it has nothing tabbable
- removed: focuses the popup itself rather than inner content when opened by touch

### `src/dialog/root/DialogRoot.test.tsx` (M)

- removed: uses intentional outside press with internal backdrop (modal=true): closes on click, not on mousedown

### `src/drawer/popup/DrawerPopup.test.tsx` (M)

- removed: stops composite navigation keys from escaping the popup

### `src/drawer/viewport/DrawerViewport.test.tsx` (M)

- added: does not ignore a touch swipe on the drawer after a pen pointerdown in a portaled descendant
- added: dismisses from a top-edge scroll container on a fast flick after a held press

### `src/internals/composite/root/CompositeRoot.test.tsx` (M)

- added: ignores focus and arrow keys from children portaled outside the root

### `src/internals/useAnchorPositioning.test.tsx` (M)

- added: updates per-side padding without applying the flip bias to shift

### `src/menu/item/MenuItem.test.tsx` (M)

- added: returns focus to the item when a Strict Mode replay focuses a different dialog element

### `src/menu/popup/MenuPopup.test.tsx` (M)

- removed: stops toolbar navigation keys without blocking ordinary key events

### `src/menu/portal/MenuPortal.test.tsx` (M)

- added: points the aria-owns relationship at the portal with that id

### `src/menu/root/MenuRoot.detached-triggers.test.tsx` (M)

- added: reads its own root, not an enclosing Menu.Root

### `src/menu/root/MenuRoot.test.tsx` (M)

- added: does not focus the trigger when it closes because the pointer left

### `src/menu/submenu-trigger/MenuSubmenuTrigger.test.tsx` (M)

- added: does not open under a pointer resting over it after a keyboard open, until the pointer moves

### `src/menu/trigger/MenuTrigger.test.tsx` (M)

- added: allows a composed menubar trigger to prevent a press without losing its tab stop
- added: does not move toggle group focus with arrow keys pressed inside the menu

### `src/menubar/Menubar.test.tsx` (M)

- removed: throws when the menubar context is missing

### `src/merge-props/mergeProps.test.ts` (M)

- added: leaves functions with non-event prop names unwrapped
- added: forwards all arguments and returns the rightmost non-standard handler result
- removed: forwards all arguments for merged non-standard event handlers

### `src/navigation-menu/content/NavigationMenuContent.test.tsx` (M)

- added: does not move focus to the next trigger with arrow keys pressed inside the content

### `src/navigation-menu/popup/NavigationMenuPopup.test.tsx` (M)

- added: transitions from the previous panel size when switching items by hover
- added: transitions from the previous panel size when the controlled value switches
- added: does not start from the closed panel size when reopening a kept-mounted popup

### `src/number-field/input/NumberFieldInput.test.tsx` (M)

- removed: allows a minus sign that replaces the selected existing sign

### `src/number-field/root/NumberFieldRoot.test.tsx` (M)

- added: cleans cancellation noise when a step leaves a much smaller value
- added: keeps a small difference when the previous value has more than 15 significant digits
- added: cleans cancellation noise when snapping to a step grid based at `min`
- added: advances on consecutive steps when snapping to a grid based at a distant `min`
- added: increments a price calculated by subtraction from its displayed cent
- added: advances when dividing by the step lands just short of a tick
- added: accepts either Swiss grouping apostrophe while editing with grouping disabled
- added: commits a typed comma group and dot decimal in a comma-decimal locale with grouping disabled
- added: keeps the thousands when the fraction is deleted after a US decimal in de-DE

### `src/number-field/utils/parse.test.ts` (M)

- added: reads a space between digits as grouping in a locale that does not group with spaces

### `src/number-field/utils/validate.test.ts` (M)

- added: steps from calculated balances on an offset price grid
- added: keeps a large fractional operand when a coarse step nearly cancels it
- added: cleans cancellation noise when stepping to a much smaller value
- added: cleans cancellation noise when the value moved by several steps
- added: snaps to a grid whose base has more decimal places than the step
- added: ignores the decimal places of `min` when not snapping
- added: leaves a step to floating point when the value is not a whole number of steps away
- added: cleans cancellation noise before explicit rounding
- added: cleans cancellation noise larger than the cleanup cap when snapping
- added: cleans cancellation noise when snapping to a step grid based at `min`
- added: advances when dividing by the step lands just short of a tick
- added: advances to the next tick when the snap base is far from the value

### `src/otp-field/root/OTPFieldRoot.test.tsx` (M)

- added: combines external and Field descriptions in order without repeating IDs
- added: omits aria-describedby when there are no description IDs
- removed: applies the Field description to the group

### `src/popover/popup/PopoverPopup.test.tsx` (M)

- added: shows the focus ring of the trigger after a keyboard close when a keepMounted popup reopens before focus returns
- added: skips the content of a closed keepMounted popup
- removed: does not relay composite keys from the popup to the toolbar

### `src/popover/root/PopoverRoot.test.tsx` (M)

- added: keeps a mouse press across an open call while already open
- added: closes as soon as focus leaves the popup on pointer down outside after a nested trigger was pressed
- added: does not close again on focus out after the popup closed
- added: closes only a tooltip open inside it on the first Escape, and itself on the next
- removed: closing via outside press: works when clicking another element inside the same shadow root
- removed: closing via outside press: works when clicking outside the shadow root
- removed: should render an internal backdrop when `true`

### `src/scroll-area/viewport/ScrollAreaViewport.test.tsx` (M)

- added: reads no viewport layout inside a content-visibility: hidden parent and measures once it is revealed

### `src/select/filter-root/SelectFilterRoot.test.tsx` (M)

- removed: keeps the toggled item highlighted after the query clears

### `src/select/popup/SelectPopup.test.tsx` (M)

- added: moves focus out of the closing popup when tabbing backward

### `src/select/root/SelectRoot.test.tsx` (M)

- added: highlights the selected item when it mounts after the value changed while open
- added: highlights an open item whose value changes to the selected value
- added: opens on the selected item after the controlled value changed while closed
- added: opens on the selected item when item values are new objects on every render
- added: keeps the value when item values are recreated without isItemEqualToValue
- added: keeps the highlight on an item deselected with the keyboard when item values are recreated

### `src/select/trigger/SelectTrigger.test.tsx` (M)

- added: ignores a held press released after the popup closed and reopened
- added: removes its document mouseup listener when unmounted during the opening press

### `src/toast/viewport/ToastViewport.test.tsx` (M)

- added: returns focus to the previously focused element
- added: returns focus to the previously focused element after every close
- added: returns focus to the element focused before the toast was first pressed
- added: keeps focus in a pressed toast while another toast closes
- added: returns focus to the previously focused element when all toasts close
- added: returns focus to the F6 origin when a toast reached with F6 is closed with the pointer

### `src/tooltip/provider/TooltipProvider.test.tsx` (M)

- added: does not re-render an unrelated trigger when another tooltip takes over the group
- added: keeps the group active for the updated timeout after it increases
- added: keeps the group active when a closed tooltip unmounts
- added: waits for the opening delay when the active trigger unmounts
- added: marks a tooltip opened from an adjacent one as instant until the group resets in Strict Mode

### `src/tooltip/root/TooltipRoot.test.tsx` (M)

- added: closes on a pointerdown on the trigger, before its click
- removed: should close when Escape is pressed

### `src/utils/popups/delay-group/FloatingDelayGroup.test.tsx` (D)

- removed: groups delays correctly
- removed: timeoutMs
- removed: resets the instant phase after Strict Mode replays the lifecycle effects
- removed: keeps the active context when an inactive consumer unmounts
- removed: keeps the timeout active when the last closed consumer unmounts
- removed: does not re-render unrelated consumers

### `src/utils/popups/element.test.ts` (M)

- added: detects interactive elements and their descendants without a boundary
- added: ignores interactive ancestors outside the boundary
- added: ignores an interactive boundary itself

### `src/utils/popups/focus/FloatingFocusManager.test.tsx` (D)

- removed: default behavior focuses first tabbable element
- removed: default behavior focuses the checked radio in a named group
- removed: ref
- removed: respects autoFocus
- removed: focuses without a frame delay when a screen reader press opens it
- removed: keeps the frame delay for a real mouse press
- removed: when true
- removed: when false
- removed: ref
- removed: calls a function while refs inside the floating element are still set
- removed: always returns to the reference for nested elements
- removed: return to the first focusable descendent of the reference, if the reference is not focusable
- removed: preserves tabbable context next to reference element if removed (modal)
- removed: preserves tabbable context next to reference element if removed (non-modal)
- removed: returns focus to reference on outside press when preventScroll is supported
- removed: passes focusVisible when returning focus after keyboard close
- removed: omits focusVisible when returning focus after pointer close
- removed: does not return focus while open when the reference changes
- removed: does not insert fallback element when return element is falsy
- removed: when true
- removed: wraps focus within the same frame as the Tab
- removed: when false
- removed: closeOnFocusOut: false keeps a non-modal element open when focus leaves
- removed: clicking a nested click trigger does not suppress the next focus-out close
- removed: false - comboboxes do not hide all other nodes
- removed: fallback to floating element when it has no tabbable content
- removed: mixed modality and nesting
- removed: true - applies aria-hidden to outside nodes
- removed: true - keeps supplied inside elements outside the floating node exposed to assistive tech
- removed: false - does not apply inert to outside nodes
- removed: false - keeps marker on top-level outside ancestor when reference has siblings
- removed: true -> false
- removed: when false
- removed: supports keepMounted behavior
- removed: treats a returnFocus resolver returning true as explicit
- removed: uses the latest explicitReturnFocus value without moving focus while open
- removed: resets close modality between keep-mounted open sessions
- removed: preserves keyboard close modality when reopening before focus restoration
- removed: clears outside pointer state between keep-mounted open sessions
- removed: focuses inside element, tabbing out focuses last document element
- removed: does not mark reference siblings due to outside focus guards
- removed: renders the aria-owns owner without changing regular reference semantics
- removed: supports setting the aria-owns owner role explicitly
- removed: shift+tab
- removed: does not focus reference when hovering it
- removed: returns focus to reference when floating element was opened by hover but is closed by esc key
- removed: returns focus to reference when floating element was opened by hover but is closed by an explicit close button
- removed: does not re-open after closing via escape key
- removed: closes when unhovering floating element even when focus is inside it
- removed: restores focus to the nearest tabbable element when the focused element becomes hidden
- removed: trapped combobox prevents focus moving outside floating element
- removed: untrapped combobox creates non-modal focus management
- removed: returns focus to last connected element
- removed: focus is placed on element with floating props when floating element is a wrapper
- removed: floating element closes upon tabbing out of modal combobox
- removed: untrapped typeable combobox closes on second tab sequence (click -> tab -> click -> tab)
- removed: focus does not return to reference when floating element is triggered by hover
- removed: uses aria-hidden instead of inert on outside nodes if opened with hover and modal=true
- removed: floating element with no focusable elements and no listbox role gets tabIndex=0 when initialFocus is -1
- removed: floating element with managed tabIndex is downgraded once content becomes tabbable
- removed: floating element with listbox role ignores tabIndex setting
- removed: handles manual tabindex on dialog floating element
- removed: standard tabbing back and forth of a non-modal floating element

### `src/utils/popups/interactions/useDismiss.test.tsx` (D)

- removed: registers outside press touch listeners as passive
- removed: dismisses with escape key
- removed: calls preventDefault on escape key dismiss
- removed: does not call preventDefault on escape key if close is canceled
- removed: does not dismiss with escape key if IME is active
- removed: does not dismiss with escape key while a composition spans a reopen
- removed: does not dismiss with the escape key that ends a composition spanning a reopen
- removed: dismisses with escape key after closing during IME composition
- removed: dismisses with outside pointer press
- removed: dismisses with reference press
- removed: dismisses with native click
- removed: outsidePress function guard
- removed: outsidePress ignored for third party elements
- removed: dismisses when clicking outside a shared shadow root
- removed: dismisses when clicking outside a shared shadow root while focus is managed
- removed: outsidePress not ignored for nested floating elements
- removed: does not dismiss with escape key
- removed: does not dismiss with reference pointer down
- removed: does not dismiss when clicking portaled children
- removed: outsidePress function guard
- removed: when true
- removed: when false
- removed: mixed
- removed: without PopupTree
- removed: when true
- removed: when false
- removed: mixed
- removed: closes only the most recently opened layer
- removed: closes the layers below when the layers above bubble
- removed: handles the Escape again once the layer above closed
- removed: when true
- removed: when false
- removed: dragging outside the floating element does not close
- removed: dragging inside the floating element does not close
- removed: dragging outside the floating element then clicking outside closes
- removed: dragging outside the floating element then clicking outside closes with mouse clicks
- removed: an outside click stopped before its target does not close on a later click inside
- removed: mouse click whose press started before open does not close
- removed: compatibility events whose pointerdown opened the floating element do not count as a new press
- removed: keyboard-generated outside click without a prior press closes
- removed: press-less outside click reporting a pointer type closes
- removed: press seen in a previous open session does not leak into a reopen
- removed: press seen before a same-batch close and reopen does not leak into the new session
- removed: press survives a redundant open dispatch while already open
- removed: press survives listener re-attachment while open
- removed: pointerdown-only press while open allows the outside click to close
- removed: non-primary-button press does not count as an outside press
- removed: cancelled press does not count as an outside press
- removed: inside click then programmatic outside click closes
- removed: inside click after drag does not cause immediate close on first outside click
- removed: drag ending on outsidePress-ignored target does not consume next outside click
- removed: press start prevented inside does not require double outside click
- removed: press start prevented inside suppresses only immediate outside click
- removed: pointercancel after prevented press start suppresses immediate outside click
- removed: nested floating elements with different portal containers

### `src/utils/popups/interactions/usePopupTypeahead.test.tsx` (A)

- added: passes the matching keydown event to onMatch
- added: cycles through matching items and wraps when a letter is repeated
- added: matches a double-letter prefix when the same letter is typed twice
- added: matches a lowercase label when Caps Lock produces an uppercase key
- added: does not depend on locale-sensitive lowercasing
- added: matches when focus is within reference
- added: matches when focus is within floating
- added: onTyping is called with typing activity
- added: onTyping is called when the popup closes without moving focus
- added: skips hidden items when matching with elementsRef
- added: does not let hidden double-letter items block rapid cycling with elementsRef
- added: skips visibility:hidden items when matching with elementsRef

### `src/utils/popups/interactions/useTypeahead.test.tsx` (M)

- added: stops reading labels at the first match
- added: adds keys typed in quick succession to one search
- added: reports that typing stopped
- removed: passes the matching keydown event to onMatch
- removed: rapidly focuses list items when they start with the same letter
- removed: bails out of rapid focus of first letter if the list contains a string that starts with two of the same letter
- removed: capslock characters continue to match
- removed: does not depend on locale-sensitive lowercasing
- removed: matches when focus is within reference
- removed: matches when focus is within floating
- removed: onTyping is called with typing activity
- removed: onTyping is called when the popup closes without moving focus
- removed: skips hidden items when matching with elementsRef
- removed: does not let hidden double-letter items block rapid cycling with elementsRef
- removed: skips visibility:hidden items when matching with elementsRef

### `src/utils/popups/portal/FloatingPortal.test.tsx` (D)

- removed: allows custom containers
- removed: allows refs as containers
- removed: allows containers to be initially null
- removed: reattaches the portal when the container changes
- removed: forwards HTML props to the portal element
- removed: uses the rendered portal ID for the aria-owns relationship
- removed: FloatingPortalLite forwards HTML props to the portal element
- removed: mounts inside an ancestor ref before the next paint
- removed: mounts children once in a connected container when a later update replaces its ref
- removed: mounts deeply nested portals inside their ancestor refs
- removed: batches sibling portals without adding commits for each container ref
- removed: restores the tab order when focus returns without a related target
- removed: keeps the tab order when focus leaves without a related target
- removed: dispatches a bubbling event from the portal to React ancestors once
- removed: dispatches a bubbling event from the portal to the portal element once
- removed: dispatches a bubbling event from a nested portal to each ancestor once
- removed: renders the content after the own children of the portal element
- removed: dispatches a bubbling event from the content to the portal element once
- removed: mounts the content once when the portal element is replaced

### `src/utils/useSwipeDismiss.test.tsx` (M)

- added: starts a vertical swipe over a horizontal scroller once the swipe axis passes the slop
- added: does not start a vertical swipe when a horizontal drag over a horizontal scroller wins the gesture
- added: starts the swipe from the start edge of a same-axis scroller on a move toward it
- added: does not start the swipe over a same-axis scroller away from its start edge
- added: reports the swipe direction without re-rendering on pointer move
- added: dismisses in the direction onRelease returns when the gesture has no attributed direction
