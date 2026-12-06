import { RULE_NAME, rule } from '../overlay-pure-model';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		"import type { BrnPopoverState } from './brn-popover-model'; import { unchanged } from './brn-popover-steps';",
		"import type { BrnMenuMove } from '@spartan-ng/brain/menu-next';",
		"import { type BrnMenuMove } from '@spartan-ng/brain/menu-next';",
		"export { brnPopoverEntering } from './brn-popover-derived';",
		'export function next(state: State, event: Event_, at: number): State { return { ...state, at }; }',
		'export function inside(point: { x: number; y: number }, polygon: readonly Point[]): boolean { return true; }',
		'interface Node { readonly state: State } export function walk(node: Node): Node { return node; }',
		'export function f(window: number, location: string) { return window + location.length; }',
		'const date = new Date(0); const fixed = Date.UTC(2020, 0);',
		'const command = { type: "start-timer", document: 1 }; const x = command.document;',
	],
	invalid: [
		{ code: "import { signal } from '@angular/core';", errors: [{ messageId: 'angularImport' }] },
		{ code: "import type { Signal } from '@angular/core';", errors: [{ messageId: 'angularImport' }] },
		{ code: "export * from '@angular/cdk/overlay';", errors: [{ messageId: 'angularImport' }] },
		{ code: "import { BrnPopover } from '../brn-popover';", errors: [{ messageId: 'outsideImport' }] },
		{ code: "import { helper } from './nested/helper';", errors: [{ messageId: 'outsideImport' }] },
		{
			code: "import { brnMenuNextIndex } from '@spartan-ng/brain/menu-next';",
			errors: [{ messageId: 'outsideImport' }],
		},
		{ code: "import '../side-effect';", errors: [{ messageId: 'outsideImport' }] },
		{ code: "const lazy = () => import('./brn-popover-steps');", errors: [{ messageId: 'outsideImport' }] },
		{ code: 'const active = document.activeElement;', errors: [{ messageId: 'ambient', data: { name: 'document' } }] },
		{ code: 'const width = window.innerWidth;', errors: [{ messageId: 'ambient' }] },
		{ code: 'const rtl = getComputedStyle(element).direction;', errors: [{ messageId: 'ambient' }] },
		{ code: 'setTimeout(() => 0, 1);', errors: [{ messageId: 'ambient' }] },
		{ code: 'queueMicrotask(() => 0);', errors: [{ messageId: 'ambient' }] },
		{ code: 'const view = globalThis;', errors: [{ messageId: 'ambient' }] },
		{ code: 'const at = Date.now();', errors: [{ messageId: 'clock', data: { name: 'Date.now' } }] },
		{ code: 'const at = performance.now();', errors: [{ messageId: 'clock' }] },
		{ code: 'const at = new Date();', errors: [{ messageId: 'clock' }] },
		{ code: 'const id = Math.random();', errors: [{ messageId: 'clock' }] },
		{
			code: 'export function f(element: HTMLElement): void {}',
			errors: [{ messageId: 'domType', data: { name: 'HTMLElement' } }],
		},
		{
			code: 'export function f(event: KeyboardEvent): string { return event.key; }',
			errors: [{ messageId: 'domType' }],
		},
		{ code: 'export interface S { anchor: Element | null }', errors: [{ messageId: 'domType' }] },
		{ code: 'export function f(node: Node): void {}', errors: [{ messageId: 'domType' }] },
		{ code: 'export const f = (x: unknown) => x instanceof HTMLButtonElement;', errors: [{ messageId: 'domType' }] },
	],
});
