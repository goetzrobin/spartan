import { RULE_NAME, rule } from '../overlay-no-linked-signal';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'class A { readonly open = computed(() => this.state().kind === "open"); }',
		'const shared = linkedSignal(() => 0);',
		'export const shared = linkedSignal(() => 0) as WritableSignal<number>;',
		'class A { readonly x = this.store.linkedSignal(() => 0); }',
		'import { linkedSignal } from "./local"; class A { readonly x = local(); }',
	],
	invalid: [
		{
			code: 'class A { private readonly _highlighted = linkedSignal(() => this.items()[0]); }',
			errors: [{ messageId: 'linkedSignal' }],
		},
		{
			code: 'class A { readonly x = linkedSignal({ source: this.items, computation: (items) => items[0] }); }',
			errors: [{ messageId: 'linkedSignal' }],
		},
		{
			code: 'class A { constructor() { this.x = linkedSignal(() => 0); } }',
			errors: [{ messageId: 'linkedSignal' }],
		},
		{
			code: 'function make() { const local = linkedSignal(() => 0); return local; }',
			errors: [{ messageId: 'linkedSignal' }],
		},
		{
			code: 'import { linkedSignal as follow } from "@angular/core"; class A { readonly x = follow(() => 0); }',
			errors: [{ messageId: 'linkedSignal' }],
		},
	],
});
