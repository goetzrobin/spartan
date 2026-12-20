# Sheet traces

Sources:

- Base UI, commit 37df60d (v1.10.0), has no sheet. Its sheet-like behaviour lives in its dialog and its drawer. The dialog tests are listed once, in `libs/brain/dialog-next/parity/dialog-traces.md`. The drawer tests are about swipes and snap points, which a shadcn sheet does not have; they are listed in `libs/brain/drawer-next/parity/drawer-traces.md`.
- ng-primitives, commit 9c4c57d, has no sheet. Its dialog tests are listed in the dialog inventory.
- shadcn's sheet on Base UI (`registry/base-nova/ui/sheet.tsx`) is the spec of the parts and the classes: Base UI's Dialog with a `side` on the content and a built-in close button.
- Our own traces, ids `sheet-<n>`. No upstream library has a sheet, so every trace here is our own.
- 1.x tests of the sheet, commit 1018df53. Ids `old-sheet-<n>`, in the last part.

The sheet (`libs/brain/sheet-next`, styled in `libs/helm/sheet-next`) is the dialog under another name. Every brain part is the dialog-next part as a host directive, so a sheet runs the dialog's code: the popover model and the dialog nesting model hold all its state, and sheet-next declares that it has none of its own (`stateless.json`). The one addition is `side` on the content.

Which traces are here: the sheet-specific behaviour (`side`, the slide in and out, the size per side, the styled parts), and the dialog behaviour that a sheet relies on and that a user of a sheet would notice, each with a test that runs a sheet. The dialog has many more traces (handles, payloads, nesting counts, shadow roots, the service); a sheet runs that code too, but they are dialog traces and are not repeated here.

Spec files: `brain` is `libs/brain/sheet-next/src/lib/brn-sheet.spec.ts`, `server` is `libs/brain/sheet-next/src/lib/brn-sheet.server.spec.ts`, `helm` is `libs/helm/sheet-next/src/lib/hlm-sheet.spec.ts`, `e2e` is `apps/ui-e2e/src/sheet-next/sheet-next.spec.ts`.

Layers: **browser** (real DOM) and **server** (Angular's server platform). Placement, animation and focus need a real page.

## Differences

Decisions where the sheet does not follow one of its sources, each with its reason. The rows for 1.x users are in `libs/cli/src/generators/healthcheck/migrations/sheet-1x.json`.

1. **`side` is an input of the content, not of the root.** shadcn's `Sheet` is Base UI's `Dialog.Root`, which renders nothing and has no side; `side` is a prop of the styled `SheetContent`, which writes `data-side` on the popup. We follow it. In Angular the styled content composes the brain content as a host directive, so the input and the `data-side` attribute are defined once, on `brnSheetPopup`, and `hlm-sheet-content` passes the input through: a brain-only sheet gets the same styling hook, and there is one definition of the concept. It is an attribute written from an input, not state. 1.x had `side` on the root, held in a `linkedSignal` the trigger wrote to (rows `side-on-content`, `side-state`; the health check moves the attribute).
2. **The side type is `BrnSide`** from `@spartan-ng/brain/popover-next` (`'top' | 'right' | 'bottom' | 'left'`), the type the anchored popups use for the same four names. No second union.
3. **`side` defaults to `right`**, as shadcn's. 1.x defaulted to `top` (row `default-side`; the health check writes `side="top"`).
4. **`side` is physical.** `left` is the left edge of the viewport in a right-to-left page too: shadcn's classes are `left-0` and `right-0`, not `start-0` and `end-0`, and 1.x placed the sheet with the CDK's physical `left()` and `right()`. Only the built-in close button follows the text direction (`end` where shadcn has `right`), as every helm part does (`sheet-31`, row `physical-side`).
5. **A trigger has no `side`.** 1.x let `brnSheetTrigger` override the side for one open by writing to the root's state. Base UI's way for a trigger to say something about the open is its payload, which the portal hands to the content; `sheet-3` is tested that way and the row `trigger-side` has the steps.
6. **The slide is shadcn's Base UI transition**, 2.5rem and a fade from `data-starting-style` and to `data-ending-style`, written in helm next to the marker class. The 1.x keyframe classes (`slide-in-from-<side>`) stay with the 1.x sheet; the shared `.spartan-sheet-content` rule has no animation of its own, so both work from it (row `slide-transition`).
7. **The backdrop fades with the keyframes of the shared `.spartan-sheet-overlay` rule**, as the dialog's does, not with shadcn's `transition-opacity` from `data-starting-style`: the engine's backdrop carries `data-open` and `data-closed` only. The four classes stay listed as "only in shadcn" by the class ratchet. Giving the backdrop the starting and ending style markers would be a change to the popover engine, for every modal.
8. **No `outline-none` on the content**, as shadcn's sheet has none. A sheet with nothing focusable and no close button takes focus itself and shows the browser's focus ring.
9. **No `brnSheetViewport`.** shadcn's sheet has no viewport part; `brnDialogViewport` works inside a sheet's portal for whoever needs one.

# The sheet

## side

1. `sheet-1` **opens against the edge named by `side`: top, right, bottom or left** (browser; covered)
   e2e: "the `<side>` sheet sits against the `<side>` edge and takes the whole edge" for each side, and "sits against the right edge over a dimmed backdrop, and the page behind it neither scrolls nor answers" for the default. helm: "opens on the right unless told, and carries the slide classes of every side". The sheet is fixed to the edge of the viewport and is not positioned against its trigger. Difference 3: right, where 1.x opened at the top.
2. `sheet-2` **marks the content with `data-side`, and with the new side when `side` changes** (browser; covered)
   brain: "marks the content with data-side, right unless told, and with the new side when it changes".
3. `sheet-3` **opens on the side a trigger names, when the trigger has its own `side`** (browser; covered)
   brain: "opens on the side the pressed trigger names in its payload". e2e: "one sheet opens on the side its trigger names in its payload". Difference 5: the trigger names the side in its payload, not in a `side` input.
4. `sheet-4` **a nested sheet uses its own side, not the side of the sheet it is in** (browser; covered)
   brain: "a nested sheet uses its own side, and Escape closes one sheet at a time". helm: "uses the nested sheet side instead of the parent sheet side". e2e: "a sheet in a sheet uses its own side, and Escape closes one at a time".

## nesting, animation and parts

1. `sheet-29` **a sheet opened from a dialog is nested in it: the dialog counts it and stays open when the sheet closes** (browser; covered)
   brain and e2e, the tests of that name ("a sheet over a dialog closes first, on the backdrop and on Escape, and leaves the dialog usable").
2. `sheet-30` **a dialog opened from a sheet is nested in it: the sheet counts it and stays open when the dialog closes** (browser; covered)
   brain and e2e ("a dialog over a sheet closes first, on the backdrop and on Escape, and leaves the sheet usable").
3. `sheet-31` **`side` is physical: `left` is the left edge of the viewport in a right-to-left page too** (browser; covered)
   e2e: "left is the left edge and right the right edge; only the close button changes corner". Difference 4.
4. `sheet-32` **carries `data-starting-style` when it is first shown and `data-ending-style` while it closes, with `data-side` kept** (browser; covered)
   brain: "starts from its starting style, and reports the open as complete once the transition ends" and "waits for the exit transition before it is removed, then reports the close as complete". e2e: "the `<side>` sheet slides in from the `<side>` and out to it before it is removed", frame by frame.
5. `sheet-33` **takes the inputs of the dialog parts under the sheet names, and names the sheet in its errors** (browser; covered)
   brain: "takes the inputs of the dialog parts under the sheet names" (a detached trigger with `handle`, `disabled` and `id`; `id` and `aria-describedby` on the content) and "names the sheet in the error of a part outside a sheet".
6. `sheet-34` **renders its triggers and no content on the server, also when it starts open** (server; covered)
   server: the test of that name. It found that a modal that starts open threw on the server when destroyed; the fix is in the popover's page block, with a dialog test (`brn-dialog-default-open.server.spec.ts`).

## Styled sheet (helm)

1. `sheet-5` **slides in from its side when it opens, and out to its side when it closes, before it is removed** (browser; covered)
   e2e: "the `<side>` sheet slides in from the `<side>` and out to it before it is removed", for each side: the offset of every frame, towards the edge only, never more than 2.5rem, with the fade. helm: "opens on the right unless told, and carries the slide classes of every side". Difference 6.
2. `sheet-6` **is as tall as the viewport on the left and right, and as wide as the viewport on the top and bottom** (browser; covered)
   e2e: "the `<side>` sheet sits against the `<side>` edge and takes the whole edge". shadcn: `h-full w-3/4 sm:max-w-sm` on the left and right, `h-auto` on the top and bottom.
3. `sheet-7` **shows a close button by default, labelled by `closeLabel`, and hides it with `showCloseButton` false** (browser; covered)
   helm: "uses the close label input for the close button, and closes from it" and "leaves the close button out with showCloseButton false". e2e: "shows a close button labelled Close in its top right corner" and "has no close button with showCloseButton false, and still closes on Escape and the backdrop".
4. `sheet-8` **renders the header, footer, title and description parts with their `data-slot`** (browser; covered)
   helm: "opens with content and closes via the close button". e2e: "shows a close button labelled Close in its top right corner" (the footer sits at the bottom edge).

# Dialog behaviour of the sheet

Each trace names the dialog trace it repeats. The test here runs a sheet.

## opening and the trigger

1. `sheet-9` **opens on a trigger press and sets `aria-expanded` on the trigger** (browser; covered; same as dialog dlg-136)
   brain: "opens on a trigger press as a labelled and described dialog".
2. `sheet-10` **has the `aria-haspopup` attribute on the trigger** (browser; covered; same as dialog dlg-137)
   brain: the same test. e2e: "click on trigger should open, click on close should close, click outside should close".
3. `sheet-11` **opens and closes with the `open` input** (browser; covered; same as dialog dlg-122)
   brain: "opens and closes with the open input".
4. `sheet-12` **stays closed when the open request is cancelled** (browser; covered; same as dialog dlg-128)
   brain: "stays closed when the open request is cancelled".
5. `sheet-13` **keeps its content mounted while closed with `keepMounted`** (browser; covered; same as dialog dlg-88)
   brain: "keeps its content mounted and hidden while closed with keepMounted".

## roles and labels

1. `sheet-14` **has the dialog role on the content** (browser; covered; same as dialog dlg-134)
   brain: "opens on a trigger press as a labelled and described dialog". helm: "opens with content and closes via the close button".
2. `sheet-15` **is labelled and described by its title and description** (browser; covered; same as dialog dlg-4)
   The same two tests.

## closing

1. `sheet-16` **reports the reason of each change: a trigger press, then Escape** (browser; covered; same as dialog dlg-127)
   brain: the test of that name.
2. `sheet-17` **closes on a press on the backdrop** (browser; covered; same as dialog dlg-7)
   brain: the test of that name. e2e: "click on trigger should open, click on close should close, click outside should close".
3. `sheet-18` **stays open on a press outside with `disablePointerDismissal`** (browser; covered; same as dialog dlg-13)
   brain: the test of that name.
4. `sheet-19` **waits for the exit animation before it is removed** (browser; covered; same as dialog dlg-22)
   brain: "waits for the exit transition before it is removed, then reports the close as complete". helm: "uses the nested sheet side instead of the parent sheet side". e2e: the slide tests.
5. `sheet-20` **reports a completed close once the exit animation finishes** (browser; covered; same as dialog dlg-144)
   brain: the same test.
6. `sheet-21` **closes from its Close part** (browser; covered; same as dialog dlg-109)
   brain: "closes from its Close part, and not from a disabled one". helm and e2e: the close tests.
7. `sheet-22` **does not close from a disabled Close part** (browser; covered; same as dialog dlg-107)
   brain: the same test.
8. `sheet-23` **closes one sheet per Escape when several are open** (browser; covered; same as dialog dlg-37)
   brain: "a nested sheet uses its own side, and Escape closes one sheet at a time". e2e: "a sheet in a sheet uses its own side, and Escape closes one at a time".

## modal and focus

1. `sheet-24` **makes the rest of the page inert and locks scrolling when modal** (browser; covered; same as dialog dlg-23)
   brain: "makes the rest of the page inert and locks scrolling while open, and frees both when it closes". e2e: "sits against the right edge over a dimmed backdrop, and the page behind it neither scrolls nor answers" turns the wheel over the page.
2. `sheet-25` **does not block the page when `modal` is false** (browser; covered; same as dialog dlg-24)
   brain: "does not block the page when modal is false".
3. `sheet-26` **moves focus to the first focusable element in the content** (browser; covered; same as dialog dlg-167)
   brain: "moves focus to the first focusable element, keeps Tab inside and gives focus back to the trigger". e2e: the keyboard tests.
4. `sheet-27` **keeps Tab inside the content** (browser; covered; same as dialog dlg-57)
   The same tests; e2e "tabs should wrap" walks the whole ring.
5. `sheet-28` **gives focus back to the trigger when it closes** (browser; covered; same as dialog dlg-173)
   The same tests, and after every close in the e2e spec.

## 1.x

Every 1.x test of the sheet, once, under its spec file, with its title word for word. Each has a port in the rewrite that carries its id. Where the port needs a changed template or asserts a changed attribute, the note names the row of `sheet-1x.json`.

<!-- prettier-ignore -->
### libs/helm/sheet/src/lib/__tests__/hlm-sheet.spec.ts

1. `old-sheet-1` **opens with content and closes via the close button** (browser; covered)
   helm: the test of that name. The 1.x host wrote `side` on `hlm-sheet`; the port writes it on the content (row `side-on-content`).
2. `old-sheet-2` **uses the close label input for the close button** (browser; covered)
   helm: "uses the close label input for the close button, and closes from it".
3. `old-sheet-3` **uses the nested sheet side instead of the parent sheet side** (browser; covered)
   helm: the test of that name, on an `<hlm-sheet>` element root. The port reads `data-closed` and `data-open` where 1.x read `data-state` (row `data-state`), and the sides are on the contents (row `side-on-content`).

### apps/ui-e2e/src/sheet/sheet.spec.ts

1. `old-sheet-4` **click on trigger should open, click on close should close, click outside should close** (browser; covered)
   e2e: the test of that name. The port reads the title's id instead of expecting `brn-dialog-title-1` (row `generated-ids`), and presses the page where 1.x pressed `.cdk-overlay-backdrop` (row `overlay-part`).
2. `old-sheet-5` **tab and enter on trigger should open, enter on close should close, escape should close** (browser; covered)
   e2e: the test of that name.
3. `old-sheet-6` **tab and space on trigger should open, tabs should wrap, space on close should close** (browser; covered)
   e2e: the test of that name. The port names every stop of the Tab ring.
