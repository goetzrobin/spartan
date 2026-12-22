# Handoff: slider-next (branch `claude/helper31-slider`)

Started from `main` `99c9b30c`. Files: `libs/brain/slider-next`, `libs/helm/slider-next`, its parity notes, `PARITY.md` by the tool.

## The 27 traces that were open

- **Real tests (3):** `sld-87`, `sld-88`, `sld-170`.
- **Recorded differences as tests (19)**, in `brn-slider-differences.ng-primitives.spec.ts`: no `dragStart` / `dragEnd` outputs (`ngsld-81`, `82`, `86` to `90`, `92`, `164`, `166`, `167`), no focus origin (`ngsld-52`, `137`, `174`), no `focusThumb()` (`ngsld-161`, `163`), no `data-press` (`ngsld-162`), value text by position (`ng-sld-6`), no tick part (`ng-sld-11`).
- **Built as options, off by default (3):** `ng-sld-8`, `ng-sld-9` as `rangeDrag: 'none' | 'range' | 'only'`; `ng-sld-10` as `inverted`.
- **Blocked (2):** `sld-177` needs `focusScope: 'registered'` in form-control-next; `sld-48` runs in WebKit only.

## Model change

The press input owns the pointer id and the finger id. A `touchstart` that no accepted `pointerdown` came before starts a gesture without a pointer: `touch-started`, then `touch-dragged` from the third move that finds a value. Only then is `data-dragging` set. A second `touchstart` ends the running gesture, commits it and starts over. Handlers added after render re-enter the Angular zone.

A press holds a `grab`: `thumb` (with the offset of the pointer) or `range` (with the value under the pointer at the press). A range move is always computed from the press, so nothing is added up. `inverted` lives in the axis, the layout and the key direction; it is no model state.

## Known and left

A thumb that is unregistered while it is pressed leaves the gesture on its index, as in Base UI, which also keeps the pressed index. It was so before this branch.
