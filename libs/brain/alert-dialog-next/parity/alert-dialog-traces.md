# Alert dialog traces

Sources, each test listed once:

- Base UI `packages/react/src/alert-dialog`, commit c89b313. Ids `adlg-<n>`. The three shared suites it runs again are one line each; their tests are listed once, under the dialog (`libs/brain/dialog-next/parity/dialog-traces.md`).

The alert dialog (`libs/brain/alert-dialog-next`) is the dialog with three differences: the content has the role `alertdialog`, a press outside never closes it or asks to, and it has no `modal` input, so it is always modal. Every part is a popover part applied through `hostDirectives`, as in the dialog. ng-primitives has no alert dialog of its own; its `ngpDialogRole` input is a dialog trace.

Statuses and layers are those of the dialog inventory. A test here is always a browser test.

Spec files: `brain` is `libs/brain/alert-dialog-next/src/lib/brn-alert-dialog.spec.ts`, `helm` is `libs/helm/alert-dialog-next/src/lib/hlm-alert-dialog.spec.ts`, `e2e` is `apps/ui-e2e/src/alert-dialog-next/alert-dialog-next.spec.ts`.

# Base UI alert dialog tests

## AlertDialogRoot.test.tsx

### shared suites run with the alert dialog parts

Each suite is one line here. Its tests are listed once, under the dialog.

1. `adlg-1` **popupConformanceTests with the role `alertdialog`** (browser; covered)
   brn-alert-dialog.spec.ts: "opens with the role alertdialog, modal, labelled and described by its parts". hlm-alert-dialog.spec.ts: "opens a styled alert dialog over a styled backdrop". alert-dialog-next.spec.ts: "opens centered over a backdrop as a labelled alert dialog with focus on Cancel". The dialog's run of the suite is the engine half.
2. `adlg-2` **dialogRootSharedTests with the alert dialog parts** (browser; covered)
   brn-alert-dialog.spec.ts: "closes on Escape and from the Close part, gives focus back, and reports each change". alert-dialog-next.spec.ts: "closes on Escape and from Cancel, and gives focus back to the trigger".
3. `adlg-3` **detachedTriggersConformanceTests with the alert dialog parts** (browser; covered)
   brn-alert-dialog.spec.ts: "opens from a detached trigger and through the handle, and leaves the other trigger alone".

4. `adlg-4` **ARIA attributes** (browser; covered)
   brn-alert-dialog.spec.ts: "opens with the role alertdialog, modal, labelled and described by its parts". hlm-alert-dialog.spec.ts: "opens a styled alert dialog over a styled backdrop". alert-dialog-next.spec.ts: "opens centered over a backdrop as a labelled alert dialog with focus on Cancel".
5. `adlg-5` **synchronizes trigger ARIA attributes when initially open with a handle** (browser; shared detached-conformance-7)
   `aria-controls` is popover trace conformance-19.
6. `adlg-6` **synchronizes detached trigger ARIA attributes when initially open with a handle** (browser; shared detached-conformance-7)
7. `adlg-7` **does not re-render inactive detached triggers when the popup opens and closes** (browser; covered)
   brn-alert-dialog.spec.ts: "opens from a detached trigger and through the handle, and leaves the other trigger alone".
8. `adlg-8` **renders a viewport** (browser; covered)
   brn-alert-dialog.spec.ts: "renders a viewport around the alert dialog, and a press on it does not close". `brnAlertDialogViewport` is the dialog's `brnDialogViewport`.

### prop: onOpenChange

9. `adlg-9` **does not close when the backdrop is clicked** (browser; covered)
   brn-alert-dialog.spec.ts: "does not close or ask to close on a press on the backdrop, and keeps focus inside". hlm-alert-dialog.spec.ts: "stays open on a backdrop press and on the action, and closes from Cancel". alert-dialog-next.spec.ts: "stays open on a press on the backdrop and keeps focus inside". No close request is reported either.
10. `adlg-10` **keeps the trigger data-popup-open attribute and handle.isOpen when a controlled close is vetoed** (model; shared conformance-5)
    brain "stays open when the close request is cancelled" shows the same on the content for a cancelled close.

### handle-backed roots

11. `adlg-11` **rewires the trigger and keeps pointer dismissal disabled after the root remounts while open** (browser; covered)
    brn-alert-dialog.spec.ts: "is still an alert dialog that ignores the backdrop after its root is created again".
12. `adlg-12` **enforces alert dialog state for handle-backed roots** (browser; covered)
    brn-alert-dialog.spec.ts: "is still an alert dialog that ignores the backdrop after its root is created again".

### modality

13. `adlg-13` **makes other interactive elements on the page inert when a modal dialog is open** (browser; covered)
    brn-alert-dialog.spec.ts: "blocks the page: inert outside, scroll locked, a backdrop over the trigger". alert-dialog-next.spec.ts: "stays open on a press on the backdrop and keeps focus inside".

## Not applicable

1. `adlg-14` **type checks in AlertDialogRoot.spec.tsx** (react-only: TypeScript checks of payload types, and that a dialog handle is refused by an alert dialog; the file has no test)
