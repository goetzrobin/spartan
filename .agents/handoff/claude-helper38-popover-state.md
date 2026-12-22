# Handoff: `state` of the 1.x popover (helper38, branch `claude/helper38-popover-state`)

## The bug, on main c573d230

`popover-2.ts` rewrote `state="open"` to `[open]="true"` by itself. Measured in Chromium with both real libraries:

| Popover                       | Open at the start | After an outside press | After Escape | Outputs, outside press |
| ----------------------------- | ----------------- | ---------------------- | ------------ | ---------------------- |
| 1.x `state="open"`            | yes               | closed                 | closed       | `open`, `closed`       |
| 1.x `[state]="s()"`, constant | yes               | closed                 | closed       | `open`, `closed`       |
| 2.0 `[open]="true"`           | yes               | still open             | still open   | `false`                |
| 2.0 `defaultOpen`             | yes               | closed                 | closed       | `false`                |

## The fix

- `state="open"` becomes `defaultOpen`, and `state="closed"` is removed.
- A bound `[state]` is not rewritten. Its step asks for a boolean and for `(openChange)`.
- Two existing cases of `popover-2.spec.ts` asserted `[open]="true"`. They now assert `defaultOpen`.
- One difference stays and is in the note: 1.x emitted `stateChanged` for the start, `openChange` does not. A handler
  beside `state="open"` that filled a variable at the start no longer does.

## Copies of the row

| Map, row                                                  | State                                                                  |
| --------------------------------------------------------- | ---------------------------------------------------------------------- |
| popover, `root-state`                                     | fixed here, the only one a health check applied                        |
| dialog and sheet, `root-state` (only in pull request 183) | report only. The step says to bind `[open]`, without `defaultOpen`     |
| command, `dialog-open`                                    | says `script`, no script exists. It binds `[open]`, no word on literal |
| collapsible, `open-inputs` and `expanded-controlled`      | right: name `defaultOpen` for a start value                            |
| toggle, `state-input`                                     | right: names `defaultPressed` for a start value                        |
| hover card, tooltip, menus, drawer                        | no row for `state`                                                     |
| select                                                    | belongs to helper32                                                    |

## The proof

Saved outside the branch, because `libs/brain` is not in the files of this task. To repeat it, save it as
`libs/brain/popover-next/src/lib/state-proof.spec.ts`, run
`pnpm exec vitest run -c libs/brain/vite.config.mts --project browser state-proof`, and read the lines with `PROOF`.
The trigger rows come from `element.click()`, which is not a full press, so they are not in the table.

```ts
import { Component, signal, type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { BrnPopover as Popover1x, BrnPopoverContent, BrnPopoverTrigger } from '@spartan-ng/brain/popover';
import { BrnPopoverImports } from '../index';

const V1 = [Popover1x, BrnPopoverContent, BrnPopoverTrigger];
const body = '<button brnPopoverTrigger>T</button>';

@Component({
	imports: [V1],
	template: `
		<div brnPopover state="open" (stateChanged)="log.push($event)">
			${body}
			<div *brnPopoverContent class="c">C</div>
		</div>
	`,
})
class V1Literal {
	log: unknown[] = [];
}
@Component({
	imports: [V1],
	template: `
		<div brnPopover [state]="s()" (stateChanged)="log.push($event)">
			${body}
			<div *brnPopoverContent class="c">C</div>
		</div>
	`,
})
class V1Bound {
	log: unknown[] = [];
	s = signal<'open' | 'closed'>('open');
}
@Component({
	imports: [BrnPopoverImports],
	template: `
		<div brnPopover [open]="true" (openChange)="log.push($event)">
			${body}
			<div *brnPopoverPortal brnPopoverPopup class="c">C</div>
		</div>
	`,
})
class V2OpenTrue {
	log: unknown[] = [];
}
@Component({
	imports: [BrnPopoverImports],
	template: `
		<div brnPopover defaultOpen (openChange)="log.push($event)">
			${body}
			<div *brnPopoverPortal brnPopoverPopup class="c">C</div>
		</div>
	`,
})
class V2DefaultOpen {
	log: unknown[] = [];
}

async function settle(f: ComponentFixture<unknown>) {
	for (let i = 0; i < 8; i++) {
		f.detectChanges();
		await f.whenStable();
		await new Promise((r) => setTimeout(r, 40));
	}
}
const dismiss: Record<string, () => void> = {
	outside: () => {
		for (const [t, C] of [
			['pointerdown', PointerEvent],
			['mousedown', MouseEvent],
			['pointerup', PointerEvent],
			['mouseup', MouseEvent],
			['click', MouseEvent],
		] as const)
			document.body.dispatchEvent(new C(t, { bubbles: true, cancelable: true, button: 0, clientX: 900, clientY: 900 }));
	},
	escape: () => {
		(document.activeElement ?? document.body).dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true }),
		);
	},
	trigger: () => {
		const b = document.querySelector('button') as HTMLButtonElement;
		b.click();
	},
};
describe.each(Object.keys(dismiss))('dismiss by %s', (how) => {
	it.each<[string, Type<{ log: unknown[] }>]>([
		['1.x state="open"', V1Literal],
		['1.x [state]', V1Bound],
		['2.0 [open]="true"', V2OpenTrue],
		['2.0 defaultOpen', V2DefaultOpen],
	])('%s', async (name, type) => {
		const f = TestBed.createComponent(type);
		document.body.appendChild(f.nativeElement);
		await settle(f);
		const start = !!document.querySelector('.c');
		dismiss[how]();
		await settle(f);
		console.log(
			`PROOF ${how} | ${name} | open at start ${start} | open after ${!!document.querySelector('.c')} | events ${JSON.stringify(f.componentInstance.log)}`,
		);
		f.destroy();
	});
});
```
