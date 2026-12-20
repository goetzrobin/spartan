# Resizable traces

Neither upstream library has resizable panels:

- Base UI, commit 37df60d (v1.10.0), has no resizable panels.
- ng-primitives, commit 9c4c57d, has no resizable panels. Its `resize` primitive (`ngpResize`) only reports an element's size from a `ResizeObserver`; it is not a panel group.
- Not inventoried: `react-resizable-panels`, which shadcn uses. It is not checked out here.
- 1.x tests of the resizable, commit 1018df53. Ids `old-rsz-<n>`, in the last part.

So this file lists our own behaviour (`libs/brain/resizable`, `libs/helm/resizable`), ids `rsz-<n>`, from what the code does today.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour and no test proves it. The missing test follows.

Every test here runs in a browser, so the layer is always `browser`. Spec file: `brn-resizable-group.spec.ts` in `libs/brain/resizable/src/lib`. There are no helm or e2e tests.

# Our own traces

## Dragging

1. `rsz-1` **dragging the handle right grows the panel before it** (browser; covered)
   brn-resizable-group.spec.ts: "grows the first panel when dragging the handle right in LTR".
2. `rsz-2` **in right to left the drag is mirrored** (browser; covered)
   brn-resizable-group.spec.ts: "shrinks the first panel when dragging right in RTL (delta mirrored)".
3. `rsz-3` **a drag ends cleanly: destroying the group or a cancelled touch removes the listeners and restores the cursor** (browser; covered)
   brn-resizable-group.spec.ts: "detaches document listeners and restores the cursor when destroyed mid-drag". brn-resizable-group.spec.ts: "ends the drag and restores the cursor when a touch is cancelled (touchcancel)".
4. `rsz-4` **minSize and maxSize bound a drag** (browser; gap)
   No test.
5. `rsz-5` **a vertical group resizes with a vertical drag** (browser; gap)
   No test.
6. `rsz-6` **dragStart, dragEnd and layoutChanged report a drag** (browser; gap)
   No test.

## Sizes and layout

7. `rsz-7` **panels start at their default sizes on the first paint, ahead of the initial layout** (browser; covered)
   brn-resizable-group.spec.ts: "keeps default sizes ahead of the initial layout values". brn-resizable-group.spec.ts: "renders panels at their default sizes on the first paint (no 50/50 flash)".
8. `rsz-8` **a panel added later gets its default size or an equal share; the others keep their proportions** (browser; covered)
   brn-resizable-group.spec.ts: "initializes a panel added after the group has rendered". brn-resizable-group.spec.ts: "uses an equal share for a panel inserted at the beginning without a default size". brn-resizable-group.spec.ts: "uses an equal share for a panel inserted in the middle without a default size". brn-resizable-group.spec.ts: "preserves resized panel proportions when a new panel is added".
9. `rsz-9` **removing a panel keeps the sizes of the others** (browser; covered)
   brn-resizable-group.spec.ts: "preserves surviving panel sizes when a dynamic panel is removed".
10. `rsz-10` **a layout set from outside is applied, also with a panel change, and applying it again changes nothing** (browser; covered)
    brn-resizable-group.spec.ts: "honors a complete external layout supplied with a panel insertion". brn-resizable-group.spec.ts: "is idempotent when re-applying the already-applied fractional layout (no NG0103 feedback)". brn-resizable-group.spec.ts: "applies an external layout update without a panel membership change".

## Keyboard and accessibility

11. `rsz-11` **arrow keys along the group direction resize by 1, with Shift by 10** (browser; covered)
    brn-resizable-group.spec.ts: "resizes by 1 with an arrow key and by 10 with Shift and an arrow key".
12. `rsz-12` **Home and End move the handle to its extremes** (browser; gap)
    No test.
13. `rsz-13` **Enter and Space collapse a collapsible panel next to the handle** (browser; covered)
    brn-resizable-group.spec.ts: "collapses the collapsible panel before the handle with %j".
14. `rsz-14` **the handle is a focusable separator with aria-orientation; a disabled handle is not focusable and ignores keys** (browser; gap)
    No test.

## 1.x

Every 1.x test of the resizable, once, under its spec file, with its title word for word. The resizable is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/brain/resizable/src/lib/brn-resizable-group.spec.ts

1. `old-rsz-1` **grows the first panel when dragging the handle right in LTR** (browser)
2. `old-rsz-2` **shrinks the first panel when dragging right in RTL (delta mirrored)** (browser)
3. `old-rsz-3` **detaches document listeners and restores the cursor when destroyed mid-drag** (browser)
4. `old-rsz-4` **ends the drag and restores the cursor when a touch is cancelled (touchcancel)** (browser)
5. `old-rsz-5` **initializes a panel added after the group has rendered** (browser)
6. `old-rsz-6` **keeps default sizes ahead of the initial layout values** (browser)
7. `old-rsz-7` **uses an equal share for a panel inserted at the beginning without a default size** (browser)
8. `old-rsz-8` **uses an equal share for a panel inserted in the middle without a default size** (browser)
9. `old-rsz-9` **preserves surviving panel sizes when a dynamic panel is removed** (browser)
10. `old-rsz-10` **preserves resized panel proportions when a new panel is added** (browser)
11. `old-rsz-11` **honors a complete external layout supplied with a panel insertion** (browser)
12. `old-rsz-12` **renders panels at their default sizes on the first paint (no 50/50 flash)** (browser)
13. `old-rsz-13` **is idempotent when re-applying the already-applied fractional layout (no NG0103 feedback)** (browser)
14. `old-rsz-14` **applies an external layout update without a panel membership change** (browser)
