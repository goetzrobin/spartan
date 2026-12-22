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

## Independent review of 62b8ed47, unedited

Verdict: approve. LOW 2 and LOW 4 are done in the next commit, which nobody has reviewed. Open: LOW 1 (the first line says
"becomes open" for a literal too), LOW 3, LOW 5, and the older gaps of question 4. The rows for dialog and sheet that it
misses are in pull request 183, as reports.

```text
# Review of the popover state fix

Commit `62b8ed47`, "fix(cli): keep a popover with a literal state able to close".

**Verdict: approve.** The bug is real, the rewrite is correct in every form I tried, and the tests fail when the fix is undone. There are no BLOCKER, HIGH or MEDIUM findings against this commit. The LOW findings are about message wording and one test gap. Question 4 turned up two older gaps of the same kind in other components. They should get their own changes.

Paths below are relative to `libs/cli/src/generators/healthcheck/`.

## Findings in this commit

### LOW 1: the first line of the message names the wrong target for a literal
- **Where:** `migrations/popover-1x.json:52` (`"to": "open"`), printed by `utils/overlay-migration.ts:133`. Ran.
- **Input:** `<div brnPopover state="closed">` or `state="open"`.
- **What happens:** the report starts with `state="closed" becomes open.` and `state="open" becomes open.` The first reads as the opposite of what the fix does. The second names the input the fix now avoids. The correct text, "becomes defaultOpen, and state="closed" goes", only comes in the third line.
- **Should happen:** the first line names `defaultOpen` for the open literal and "removed" for the closed one, for example with a target per finding, or with `to` written as "defaultOpen, or open when bound".

### LOW 2: the step for a bound state does not offer `defaultOpen`
- **Where:** `migrations/popover-1x.json:55`. Ran.
- **Input:** `<div brnPopover [state]="'open'">`, or a one-way `[state]="s()"` that only sets the start.
- **What happens:** the finding correctly goes to a person, but the only advice is `[open]` plus a write-back in `(openChange)`. For a constant, that means adding a signal and a handler where `defaultOpen` is enough.
- **Should happen:** add one clause: "use defaultOpen if the binding only sets the start value". The toggle, tabs and collapsible rows already say this.

### LOW 3: the lost first `open` event is explained, but nothing marks the handler that depends on it
- **Where:** `healthchecks/popover-2.ts:138-149`; the spec has this exact input and expects the result at `healthchecks/popover-2.spec.ts:142`. Ran in Chromium.
- **Input:** `state="open" (stateChanged)="isOpen = $event === 'open'"`.
- **What happens:** 1.x emits `open` at the start, so `isOpen` becomes true. After the fix, `defaultOpen (openChange)="isOpen = $event"` emits nothing at the start, so `isOpen` keeps its initial value until the first close. The second run is clean, so nothing points at it afterwards.
- **Should happen:** the note already says this, and the old `[open]="true"` rewrite had the same gap, so it is not a regression. When both attributes are on one tag, the finding could say "set the initial value yourself".

### LOW 4: no test protects the `kind === 'plain'` guard
- **Where:** `healthchecks/popover-2.ts:138`. Ran as a mutation.
- **Input:** `[state]="open"`, where `open` is a component field.
- **What happens:** today it is correctly left to a person. With `kind === 'plain'` removed, that binding would be rewritten to `defaultOpen`, and all 58 tests still pass.
- **Should happen:** add `[state]="open"` to the "leaves the bound %s to a person" cases.

### LOW 5 (older, not from this commit): escaped quotes in a `.ts` template are not seen
- **Where:** `utils/template-tags.ts:40`. Ran.
- **Input:** `template: '<hlm-popover state=\'open\'></hlm-popover>'`.
- **What happens:** the tag is not matched, so there is no report and no fix, and the check passes. This affects every attribute on such a tag, not only `state`.

## 1. Is the claim true?

Yes. I read both versions and ran them side by side in Chromium with the brain directives.

| Template | Starts open | After Escape | After an outside press | Trigger opens it again | Events at the start |
|---|---|---|---|---|---|
| 1.x `state="open"` | yes | closed | closed | yes | `open` |
| 1.x `[state]="s()"`, no handler | yes | closed | closed | yes | `open` |
| 2.0 `[open]="true"` (old rewrite) | yes | **still open** | **still open** | n/a | none |
| 2.0 `defaultOpen` (new rewrite) | yes | closed | closed | yes | none |
| 1.x `state="closed"` | no | n/a | n/a | yes | none |
| 2.0 with no attribute (new rewrite) | no | n/a | n/a | yes | none |
| 2.0 `[open]="false"` (old rewrite) | no | n/a | n/a | **never opens** | none |

- The old rewrite of `state="closed"` was just as broken: neither the trigger nor `api.open()` could open the popover. The commit message does not mention this, but the commit fixes it.
- **Why it happens:** the 1.x `BrnOverlay` runs an effect that calls `open()` or `close()` only when `state` changes. In 2.0, `BrnPopover` treats any defined `open` as controlled.
- **Focus:** it moves into the content at the start in both versions.
- **Helm:** `HlmPopover` in `popover-next` forwards `defaultOpen` (read).

## 2. Does the rewrite change behaviour or break a template?

I found no broken template. All of these were run.

- **Rewritten correctly:**
  - `hlm-popover`, `hlmPopover`, `brn-popover` and `brnPopover`
  - double quotes, single quotes, no quotes, and spaces around `=`
  - self-closing tags
  - tags over several lines (removing `state="closed"` leaves no blank line)
  - several edits on one tag
  - inline templates in backticks, single quotes and double quotes
  - a test `render(...)` call
- **Left alone, correctly:** `[attr.state]`, `data-state`, and `state` on `hlm-dialog`.
- **Left to a person:** `[state]`, `bind-state`, `state="{{ x }}"` and a bare `state`.
- **Handler beside it:** a `(stateChanged)` handler that compares with `'open'` or `'closed'` is rewritten. `on($event)` is reported and left.
- **References:** `p.open()` becomes `p.api.open()` (brain) or `p.popover.open()` (helm). It works after `state="closed"` is removed. With the old `[open]="false"` it did nothing.
- **Second run:** a second fix changed nothing in any case. Only findings meant for a person remained.
- **Messages:** the step reads correctly for the literal and the bound case, apart from LOW 1 and LOW 2.

## 3. Do the tests prove it?

Yes, except for LOW 4. The spec passes, 58 of 58.

| Mutation | Result |
|---|---|
| Write `[open]="true"` again | 4 tests fail |
| Write `[open]="false"` for closed | 1 fails |
| Remove `state="closed"` but keep the space before it | 1 fails |
| Swap open and closed | 5 fail |
| Stop reporting a bound state | 4 fail |
| Drop the `kind === 'plain'` guard | **none fail** |

**The two changed expectations are legitimate.** Both asserted `[open]="true"`, which is the bug itself. Each now asserts `defaultOpen`, and the rest of each assertion is unchanged. No test was removed or loosened. The spec checks text only, so the runtime behaviour is shown by the browser run above, not by a test in the commit.

Also run: the migration docs page matches the map (`migration-docs.mjs --check`), Prettier passes on the two TypeScript files and the map, and the CLI spec project type-checks.

## 4. Is the same mistake elsewhere?

**No other healthcheck makes this rewrite automatically.** The nearest candidate, `pagination-page.ts` (`currentPage` to `page`), is safe because both are `model()` inputs on the numbered paginations (read).

**Rows that already warn about it (read):** checkbox, switch, radio group, slider, tabs, toggle, toggle group, collapsible, accordion, and the `checked` input of the three menus.

**Gaps, all older than this commit:**

- **MEDIUM: dialog, alert dialog and sheet have no row for `state`, `(stateChanged)` or `(closed)`.** `migrations/dialog-1x.json` and `migrations/sheet-1x.json` never mention these inputs and outputs, and I found no healthcheck that reads them.
  - Ran: `<div brnDialog state="open">` opens in 1.x. On the 2.0 dialog it stays closed, with no error, because a static unknown attribute is ignored.
  - Should happen: the dialog gets the same row and rewrite as the popover. Alert dialog and sheet were read, not run.
- **MEDIUM: select has no row for a one-way `[value]`.** `migrations/select-1x.json` does not mention it.
  - Ran: with `[value]="'apple'"`, picking "orange" shows orange in 1.x and stays on apple in 2.0.
  - Combobox, autocomplete and navigation menu look the same from the code: a 1.x `model()` became a controlled input. Combobox and navigation menu have no row for it, and autocomplete has no map at all. Those three were read, not run.
- **LOW: `migrations/command-1x.json:104` (`dialog-open`).** The step says to bind `[open]="state === 'open'"` and `(openChange)`, but not that the value must be written back, or that `defaultOpen` fits a start value. The 1.x command dialog manages itself after the start. The row says `"by": "script"`, but I found no healthcheck that handles it. Read.
- **Hover card and tooltip:** 1.x has no open or state input, so the mistake cannot occur there. Read.

## Not checked

- The helm popover in a browser. I ran the brain directives and only read the helm wrapper.
- Server rendering. 1.x opens after the first render in the browser, while 2.0 handles `defaultOpen` in `ngOnInit`, so the server HTML may differ.
- Several popovers starting open on one page, or a start-open popover inside a dialog.
- The whole CLI test suite, lint and build. I ran only the popover-2 spec, the docs check, Prettier and the type check.
- The rendered migration page in the docs app.
```
