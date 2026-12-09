# Sheet traces

Sources:

- Base UI, commit c89b313, has no sheet. Its sheet-like behaviour lives in its dialog and its drawer. The dialog tests are listed once, in `libs/brain/dialog-next/parity/dialog-traces.md`. The drawer tests are about swipes and snap points, which a shadcn sheet does not have; they are listed in `libs/brain/drawer-next/parity/drawer-traces.md`.
- ng-primitives, commit 9c4c57d, has no sheet. Its dialog tests are listed in the dialog inventory.
- Our own traces, ids `sheet-<n>`. No upstream library has a sheet, so every trace here is our own.
- 1.x tests of the sheet, commit 1018df53. Ids `old-sheet-<n>`, in the last part.

A sheet, as shadcn builds it, is a dialog that slides in from one side of the screen. There is no `-next` sheet yet. It will live in `libs/brain/sheet-next`, with its styled form in `libs/helm/sheet-next` and its browser tests in `apps/ui-e2e/src/sheet-next`. The legacy sheet (`libs/brain/sheet`, `libs/helm/sheet`) will be replaced, so its tests carry no tags.

Which traces are here: the sheet-specific behaviour (`side`, the slide in and out, the size per side, the styled parts), and the dialog behaviour that a sheet relies on and that a user of a sheet would notice. The dialog has many more traces (handles, payloads, nesting counts, shadow roots); a sheet built on `BrnDialog` runs that code too, but they are dialog traces and are not repeated here.

Each note holds the layer and one status:

- **shared**: the note reads `shared dialog:dlg-<n>`. A sheet built on `BrnDialog` runs the same code, so the trace counts as done when the dialog trace is done.
- **missing feature**: the `-next` sheet does not exist yet. The legacy sheet has each of these, except where the note says otherwise.

Layers: **browser** (real DOM). Every sheet trace is a browser test: placement, animation and focus need a real page.

# The sheet

## side

1. `sheet-1` **opens against the edge named by `side`: top, right, bottom or left** (browser; missing feature)
   shadcn's sheet defaults to `right`; the legacy spartan sheet defaults to `top`. The sheet is fixed to the edge of the viewport and is not positioned against its trigger.
2. `sheet-2` **marks the content with `data-side`, and with the new side when `side` changes** (browser; missing feature)
3. `sheet-3` **opens on the side a trigger names, when the trigger has its own `side`** (browser; missing feature)
   The legacy `brnSheetTrigger` has a `side` input that overrides the sheet's for that open. shadcn has no such input.
4. `sheet-4` **a nested sheet uses its own side, not the side of the sheet it is in** (browser; missing feature)

## nesting, animation and parts

1. `sheet-29` **a sheet opened from a dialog is nested in it: the dialog counts it and stays open when the sheet closes** (browser)
2. `sheet-30` **a dialog opened from a sheet is nested in it: the sheet counts it and stays open when the dialog closes** (browser)
3. `sheet-31` **`side` is physical: `left` is the left edge of the viewport in a right-to-left page too** (browser)
4. `sheet-32` **carries `data-starting-style` when it is first shown and `data-ending-style` while it closes, with `data-side` kept** (browser)
5. `sheet-33` **takes the inputs of the dialog parts under the sheet names, and names the sheet in its errors** (browser)
6. `sheet-34` **renders its triggers and no content on the server, also when it starts open** (server)

## Styled sheet (helm)

1. `sheet-5` **slides in from its side when it opens, and out to its side when it closes, before it is removed** (browser; missing feature)
   The content carries the open or closed state and its side, and the styles pick the slide for that side. The dialog half, waiting for the exit animation, is `sheet-19`.
2. `sheet-6` **is as tall as the viewport on the left and right, and as wide as the viewport on the top and bottom** (browser; missing feature)
   shadcn: `h-full w-3/4 sm:max-w-sm` on the left and right, `h-auto` on the top and bottom.
3. `sheet-7` **shows a close button by default, labelled by `closeLabel`, and hides it with `showCloseButton` false** (browser; missing feature)
4. `sheet-8` **renders the header, footer, title and description parts with their `data-slot`** (browser; missing feature)

# Dialog behaviour of the sheet

## opening and the trigger

1. `sheet-9` **opens on a trigger press and sets `aria-expanded` on the trigger** (browser; missing feature; same as dialog dlg-136)
2. `sheet-10` **has the `aria-haspopup` attribute on the trigger** (browser; missing feature; same as dialog dlg-137)
3. `sheet-11` **opens and closes with the `open` input** (browser; missing feature; same as dialog dlg-122)
4. `sheet-12` **stays closed when the open request is cancelled** (browser; missing feature; same as dialog dlg-128)
5. `sheet-13` **keeps its content mounted while closed with `keepMounted`** (browser; missing feature; same as dialog dlg-88)

## roles and labels

1. `sheet-14` **has the dialog role on the content** (browser; missing feature; same as dialog dlg-134)
2. `sheet-15` **is labelled and described by its title and description** (browser; missing feature; same as dialog dlg-4)

## closing

1. `sheet-16` **reports the reason of each change: a trigger press, then Escape** (browser; missing feature; same as dialog dlg-127)
2. `sheet-17` **closes on a press on the backdrop** (browser; missing feature; same as dialog dlg-7)
3. `sheet-18` **stays open on a press outside with `disablePointerDismissal`** (browser; missing feature; same as dialog dlg-13)
4. `sheet-19` **waits for the exit animation before it is removed** (browser; missing feature; same as dialog dlg-22)
5. `sheet-20` **reports a completed close once the exit animation finishes** (browser; missing feature; same as dialog dlg-144)
6. `sheet-21` **closes from its Close part** (browser; missing feature; same as dialog dlg-109)
7. `sheet-22` **does not close from a disabled Close part** (browser; missing feature; same as dialog dlg-107)
8. `sheet-23` **closes one sheet per Escape when several are open** (browser; missing feature; same as dialog dlg-37)

## modal and focus

1. `sheet-24` **makes the rest of the page inert and locks scrolling when modal** (browser; missing feature; same as dialog dlg-23)
2. `sheet-25` **does not block the page when `modal` is false** (browser; missing feature; same as dialog dlg-24)
3. `sheet-26` **moves focus to the first focusable element in the content** (browser; missing feature; same as dialog dlg-167)
4. `sheet-27` **keeps Tab inside the content** (browser; missing feature; same as dialog dlg-57)
5. `sheet-28` **gives focus back to the trigger when it closes** (browser; missing feature; same as dialog dlg-173)

## 1.x

Every 1.x test of the sheet, once, under its spec file, with its title word for word. The sheet is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

<!-- prettier-ignore -->
### libs/helm/sheet/src/lib/__tests__/hlm-sheet.spec.ts

1. `old-sheet-1` **opens with content and closes via the close button** (browser)
2. `old-sheet-2` **uses the close label input for the close button** (browser)
3. `old-sheet-3` **uses the nested sheet side instead of the parent sheet side** (browser)

### apps/ui-e2e/src/sheet/sheet.spec.ts

1. `old-sheet-4` **click on trigger should open, click on close should close, click outside should close** (browser)
2. `old-sheet-5` **tab and enter on trigger should open, enter on close should close, escape should close** (browser)
3. `old-sheet-6` **tab and space on trigger should open, tabs should wrap, space on close should close** (browser)
