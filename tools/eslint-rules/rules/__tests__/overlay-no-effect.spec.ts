import { RULE_NAME, rule } from '../overlay-no-effect';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'class A { readonly open = computed(() => this.state().kind === "open"); }',
		'class A { constructor() { afterNextRender(() => this.measure()); } }',
		'class A { run() { this.runner.effect(() => 0); } }',
		'import { effect } from "./local"; sideEffect(() => 0);',
	],
	invalid: [
		{
			code: 'class Child { constructor() { effect(() => { const mail = this.parent.mailbox(); if (mail) this.close(mail.keep); }); } }',
			errors: [{ messageId: 'effect', data: { name: 'effect' } }],
		},
		{
			code: 'class A { private readonly _sync = effect(() => this.popover.send({ type: "program-close" })); }',
			errors: [{ messageId: 'effect' }],
		},
		{
			code: 'class A { constructor() { afterRenderEffect(() => this.place()); } }',
			errors: [{ messageId: 'effect', data: { name: 'afterRenderEffect' } }],
		},
		{
			code: 'import { effect as watch } from "@angular/core"; class A { constructor() { watch(() => this.sync()); } }',
			errors: [{ messageId: 'effect', data: { name: 'effect' } }],
		},
		{
			code: 'function bind() { effect(() => 0); effect(() => 1); }',
			errors: [{ messageId: 'effect' }, { messageId: 'effect' }],
		},
	],
});
