# Red tests for the engine

Upstream scenarios (Base UI 37df60d) that fail on the engine of main 6d31fa79. They sit here so that no
gate runs them. To run one, drop the `.txt` and copy it to `libs/brain/popover-next/src/lib/` (the dialog file to
`libs/brain/dialog-next/src/lib/`) and start vitest on it.

| File                                                                           | Notes in the handoff file                 |
| ------------------------------------------------------------------------------ | ----------------------------------------- |
| `popover-dismiss.spec.ts.txt`                                                  | 1, 3, 4 (reduced), 5, 6 (one case), 7     |
| `popover-close-type.spec.ts.txt`                                               | 8                                         |
| `popover-focus.spec.ts.txt`                                                    | 10: popup-11, popup-13, root-99, root-109 |
| `popover-hover-switch.spec.ts.txt`                                             | 12                                        |
| `popover-two-titles.spec.ts.txt`                                               | open bug: the upper title wins            |
| `dialog-focus.spec.ts.txt`                                                     | 8 (dlg-231) and 10 (dlg-213, dlg-214)     |
| `helm-popover-select-hover.spec.ts.txt` (to `libs/helm/popover-next/src/lib/`) | 14                                        |

Notes 2, 9 and 11 have no test here: they were read from the source, not run.
