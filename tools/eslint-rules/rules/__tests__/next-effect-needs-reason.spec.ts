import { RULE_NAME, rule } from '../next-effect-needs-reason';
import { run } from './tester';

const lib = 'libs/brain/toast-next/src/lib/brn-toast.ts';
const spec = 'libs/brain/toast-next/src/lib/brn-toast.spec.ts';

run(RULE_NAME, rule, {
	valid: [
		{ filename: lib, code: 'class A { readonly open = computed(() => this.state().kind === "open"); }' },
		{ filename: lib, code: 'class A { readonly x = this.store.effect(() => 0); }' },
		{
			filename: spec,
			code: 'class Host {\n\tconstructor() {\n\t\t// effect: the app adds a toast from its own effect\n\t\teffect(() => this.toasts.add({}));\n\t}\n}',
		},
		{
			filename: spec,
			code: 'class Host {\n\t// effect: the app adds a toast from its own effect\n\treadonly ref = effect(() => this.toasts.add({}));\n}',
		},
		{
			filename: spec,
			code: 'function host() {\n\t/* effect: the app reads the open state in an effect */\n\tconst ref = effect(() => open());\n\treturn ref;\n}',
		},
	],
	invalid: [
		{
			filename: lib,
			code: 'class A { constructor() { effect(() => this.sync()); } }',
			errors: [{ messageId: 'forbidden' }],
		},
		{
			filename: lib,
			code: 'class A {\n\tconstructor() {\n\t\t// effect: we really want one\n\t\teffect(() => this.sync());\n\t}\n}',
			errors: [{ messageId: 'forbidden' }],
		},
		{
			filename: spec,
			code: 'class Host { constructor() { effect(() => this.toasts.add({})); } }',
			errors: [{ messageId: 'needsReason' }],
		},
		{
			filename: spec,
			code: 'class Host {\n\tconstructor() {\n\t\t// the app adds a toast\n\t\teffect(() => this.toasts.add({}));\n\t}\n}',
			errors: [{ messageId: 'needsReason' }],
		},
		{
			filename: spec,
			code: 'class Host {\n\tconstructor() {\n\t\t// effect:\n\t\teffect(() => this.toasts.add({}));\n\t}\n}',
			errors: [{ messageId: 'needsReason' }],
		},
		{
			filename: spec,
			code: 'class Host {\n\tconstructor() {\n\t\t// effect: the app adds a toast\n\n\t\tconst other = 1;\n\t\teffect(() => this.toasts.add({}));\n\t}\n}',
			errors: [{ messageId: 'needsReason' }],
		},
	],
});
