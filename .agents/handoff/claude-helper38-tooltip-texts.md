# Handoff: more texts in the rewrite of `Tooltip 2.0` (helper38)

Branch `claude/helper38-tooltip-texts`. The fix rewrote only fixed texts. It now also takes:

| 1.x                                                                                 | 2.0 content                                                                            |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `hlmTooltip="Bold {{ key }}"`, with a letter or digit outside the expressions       | the same text                                                                          |
| `[hlmTooltip]="'Next page'"`                                                        | `Next page`                                                                            |
| `[hlmTooltip]="on ? 'On' : 'Off'"`, and a sum with a text in it                     | `{{ on ? 'On' : 'Off' }}`                                                              |
| `[hlmTooltip]="day \| date: 'medium'"`, and other pipes that give a text or nothing | `{{ day \| date: 'medium' }}`, and `[disabled]="!(day \| date: 'medium')"` on the root |

- An empty text showed no tooltip in 1.x and would open an empty one in 2.0. So the root is disabled while a pipe gives nothing.
- A value or a call stays a finding: it can hold a template.
- A bound `[disabled]` on a native element without `hlmBtn` becomes `[attr.disabled]="(…) || null"`. The trigger of 2.0 has an
  input of that name, which would take it from the element.
- A `hlmDropdownMenuTrigger` without a value, which `Menus 2.0` writes, can stand beside the tooltip.

## Proof

- `tooltip-2-rewrite.spec.ts` compiles the result with strict templates against `tooltip-next`.
- In Chromium, with a test that is not in the repository: no tooltip while the date is null, the date once it is there, a text
  with an expression, and a native button that is disabled and enabled again.
- Lessify/localess at `3994da77`, dry run: 24 of 138 tooltips: 16 with `{{ }}`, 4 string literals, 1 date and 3 fixed texts on a
  button with `[disabled]`.

## A correction to `claude-helper38-localess-table.md`

It says "20 a condition between texts". That is wrong. Almost all of them are `value?.toDate() | date: 'medium'`: the pattern that
counted them took `?.` and `:` for a condition. Most stand on `<td *llCellDef>`. That directive needs the cell itself, so the
root cannot go around it, and they stay findings.
