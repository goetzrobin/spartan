# Handoff: slider-next (branch `claude/helper31-slider`)

Started from `main` `99c9b30c`. Files: `libs/brain/slider-next`, `libs/helm/slider-next`, its parity notes, `PARITY.md` by the tool.

## The 27 traces that were open

- **Done here (3):** `sld-87`, `sld-88`, `sld-170`.
- **Waits for a confirmation (11):** `ngsld-81`, `82`, `86` to `90`, `92`, `164`, `166`, `167`, the `dragStart` / `dragEnd` outputs. The inventory header records an owner decision against them, but the notes of these traces still ask the owner. If it stands, write each as a difference test.
- **Blocked (2):** `sld-177` needs form-control-next to take the thumbs as the focus scope of the field; `sld-48` runs in WebKit only.
- **Owner questions (11):** touch focus origin (`ngsld-52`, `137`, `174`), `focusThumb()` (`ngsld-161`, `163`), `data-press` (`ngsld-162`), and the 1.x behaviours `ng-sld-6`, `8`, `9`, `10`, `11`.

## Model change

A `touchstart` that no `pointerdown` came before starts a gesture without a pointer: `pointerId` is `null` and the press input is `touch-started`, then `touch-dragged` from the third move on. Only then is `data-dragging` set. Pointer presses are unchanged.
