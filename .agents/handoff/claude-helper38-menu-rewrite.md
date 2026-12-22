# Handoff: the rewrite of a 1.x dropdown menu in `Menus 2.0` (helper38)

Branch `claude/helper38-menu-rewrite`.

```html
<button hlmBtn [hlmDropdownMenuTrigger]="menu" side="right">M</button>
<ng-template #menu><hlm-dropdown-menu sideOffset="2">…</hlm-dropdown-menu></ng-template>
```

```html
<ng-container hlmDropdownMenu side="right" sideOffset="8">
	<button hlmBtn hlmDropdownMenuTrigger>M</button>
	<hlm-dropdown-menu-content *hlmDropdownMenuPortal>…</hlm-dropdown-menu-content>
</ng-container>
```

## When it runs

- One button and one `ng-template` in the same file, with only white space or a comment between them, in either order. So both
  see the same variables, and no name changes its meaning.
- Nothing else uses the template: no second trigger, no outlet, block, variable or text, and no query in the component.
- The component imports `HlmDropdownMenuImports`, the helm of the workspace has the parts of 2.0 or gets them with the fix, and
  this CLI has them too.
- The list has plain items. A submenu, a checkbox or radio item, a nested menu, `$event` of `(triggered)`, data for the
  template, an output of the trigger, a bound `sideOffset`, a tooltip on the list and a field of a form around it stay
  findings. So does a button with a directive other than `hlmBtn`, `hlmInputGroupButton` and `hlmTooltip`.
- `hlmTooltip="text"` on the button stays, with its own finding. 2.0 throws for it until a person changes it. The button can
  then get the tooltip around it, inside the menu.

## Proof

- `menus-2-rewrite.spec.ts` compiles the result with strict templates against `dropdown-menu-next`.
- In Chromium, with a test that is not in the repository: the rewritten menu opens on a click, runs its item and closes, also
  with `*ngIf`, with the list as an attribute, and with a tooltip around the button. A disabled button stays closed.
- Lessify/localess at `3994da77`: 16 of 27 triggers, and 38 findings of the menus where there were 75. The 11 others: 4 with radio
  or checkbox items, 2 on `hlmSidebarMenuButton`, 2 templates with one name, 2 with something between button and template, and
  1 with a tooltip on the list.

## Shared code

`helmHasParts` of `Tooltip 2.0` moved to `helm-copies.ts`. It also asks whether this CLI has the parts: a CLI that still ships the
1.x library no longer counts as one that brings those of 2.0.
