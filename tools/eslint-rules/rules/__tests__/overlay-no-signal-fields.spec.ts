import { RULE_NAME, rule } from '../overlay-no-signal-fields';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'class A { readonly open = computed(() => this.state().kind === "open"); }',
		'class A { readonly delay = input(300); readonly changed = output<boolean>(); }',
		'class A { read() { const local = signal(0); return local(); } }',
		'const shared = signal(0);',
		'class A { readonly x = this.store.signal(0); }',
		'class A { open() { this._state.set(next); } }',
		'import { signal } from "@angular/core"; class A { readonly x = mySignal(0); }',
	],
	invalid: [
		{
			code: 'class A { private readonly _children = signal<readonly Child[]>([]); }',
			errors: [{ messageId: 'signalField', data: { name: '_children' } }],
		},
		{
			code: 'class A { readonly mailbox = signal<{ keep: boolean; timing: string } | null>(null); }',
			errors: [{ messageId: 'signalField', data: { name: 'mailbox' } }],
		},
		{ code: 'class A { #open = signal(false); }', errors: [{ messageId: 'signalField', data: { name: '#open' } }] },
		{ code: 'class A { x = signal(0) as WritableSignal<number>; }', errors: [{ messageId: 'signalField' }] },
		{
			code: 'class A { readonly x: WritableSignal<number>; constructor() { this.x = signal(0); } }',
			errors: [{ messageId: 'signalField', data: { name: 'x' } }],
		},
		{
			code: 'import { signal as state } from "@angular/core"; class A { readonly x = state(0); }',
			errors: [{ messageId: 'signalField', data: { name: 'x' } }],
		},
	],
});
