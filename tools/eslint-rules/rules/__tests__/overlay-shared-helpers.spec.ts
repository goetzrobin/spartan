import { RULE_NAME, rule } from '../overlay-shared-helpers';
import { run } from './tester';

const options = [{ home: ['/libs/brain/core/src/'] }];
const radio = '/repo/libs/brain/radio-group-next/src/lib/brn-radio-group-dom.ts';
const core = '/repo/libs/brain/core/src/helpers/focus-stays-inside.ts';

run(RULE_NAME, rule, {
	valid: [
		{
			code: "import { brnFocusStaysInside } from '@spartan-ng/brain/core'; if (brnFocusStaysInside(host, event)) stay();",
			options,
			filename: radio,
		},
		{
			code: 'function inside(host, event) { return event.relatedTarget instanceof Node && host.contains(event.relatedTarget); }',
			options,
			filename: core,
		},
		{
			code: 'const inside = event.target instanceof Node && host.contains(event.target);',
			options,
			filename: radio,
		},
		{
			code: 'const inside = event.relatedTarget instanceof Node && host.contains(other.relatedTarget);',
			options,
			filename: radio,
		},
		{
			code: 'const inside = event.relatedTarget instanceof Element && host.contains(event.relatedTarget);',
			options,
			filename: radio,
		},
		{
			code: 'const inside = event.relatedTarget instanceof Node || host.contains(event.relatedTarget);',
			options,
			filename: radio,
		},
		{
			code: 'const inside = event.relatedTarget instanceof Node && this._inside(host, event.relatedTarget);',
			options,
			filename: radio,
		},
		{
			code: "import { brnPointerTypeOf } from '@spartan-ng/brain/core'; const input = brnPointerTypeOf(event);",
			options,
			filename: radio,
		},
		{
			code: "export function brnPointerTypeOf(event) { return event.pointerType === 'pen' ? 'pen' : 'mouse'; }",
			options,
			filename: '/repo/libs/brain/core/src/helpers/brn-pointer-type-of.ts',
		},
		{
			code: "if (event.pointerType === 'mouse') this.hover();",
			options,
			filename: radio,
		},
		{
			code: "if (event.pointerType !== 'touch') this.hover();",
			options,
			filename: radio,
		},
		{
			code: "const pen = tool.kind === 'pen';",
			options,
			filename: radio,
		},
		{
			code: "import { brnModifiersOf } from '@spartan-ng/brain/core'; const modifiers = brnModifiersOf(event);",
			options,
			filename: radio,
		},
		{
			code: "const MODIFIERS = [['Shift', (flags) => flags.shiftKey], ['Meta', (flags) => flags.metaKey]];",
			options,
			filename: '/repo/libs/brain/core/src/modifier-key.ts',
		},
		{
			code: "const pair = ['Shift', event.altKey];",
			options,
			filename: radio,
		},
		{
			code: "const keys = ['Shift', 'Control'];",
			options,
			filename: radio,
		},
		{
			code: 'if (event.shiftKey) extend();',
			options,
			filename: radio,
		},
		{
			code: 'const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;',
			options,
			filename: radio,
		},
		{
			code: "const label = event.metaKey ? 'Control' : 'Meta';",
			options,
			filename: radio,
		},
	],
	invalid: [
		{
			code: 'function inside(host, event) { return event.relatedTarget instanceof Node && host.contains(event.relatedTarget); }',
			options,
			filename: radio,
			errors: [{ messageId: 'focusStaysInside' }],
		},
		{
			code: 'if (event.relatedTarget instanceof Node && content?.contains(event.relatedTarget)) return;',
			options,
			filename: '/repo/libs/brain/hover-card-next/src/lib/brn-hover-card-trigger.ts',
			errors: [{ messageId: 'focusStaysInside' }],
		},
		{
			code: 'const inside = open && blur.relatedTarget instanceof Node && this.host.contains(blur.relatedTarget);',
			options,
			filename: radio,
			errors: [{ messageId: 'focusStaysInside' }],
		},
		{
			code: "if (event.pointerType === 'touch') last = 'touch'; else last = event.pointerType === 'pen' ? 'pen' : 'mouse';",
			options,
			filename: '/repo/libs/brain/navigation-menu-next/src/lib/brn-navigation-menu-trigger.ts',
			errors: [{ messageId: 'pointerTypeOf' }],
		},
		{
			code: "function input(event) { if ('pen' === event.pointerType) return 'pen'; return 'mouse'; }",
			options,
			filename: radio,
			errors: [{ messageId: 'pointerTypeOf' }],
		},
		{
			code: "const notPen = event.pointerType !== 'pen';",
			options,
			filename: radio,
			errors: [{ messageId: 'pointerTypeOf' }],
		},
		{
			code: "const MODIFIERS = [['Shift', (event) => event.shiftKey], ['Control', (event) => event.ctrlKey]];",
			options,
			filename: '/repo/libs/brain/select-next/src/lib/brn-select-keys.ts',
			errors: [{ messageId: 'modifiersOf' }, { messageId: 'modifiersOf' }],
		},
		{
			code: "const held = [['Alt', event.altKey]];",
			options,
			filename: '/repo/libs/brain/command-next/src/lib/brn-command-dom.ts',
			errors: [{ messageId: 'modifiersOf' }],
		},
		{
			code: "const held = []; if (event.metaKey) held.push('Meta');",
			options,
			filename: '/repo/libs/brain/calendar-next/src/lib/brn-calendar-day.ts',
			errors: [{ messageId: 'modifiersOf' }],
		},
		{
			code: 'const held = event.ctrlKey ? ["Control"] : [];',
			options,
			filename: radio,
			errors: [{ messageId: 'modifiersOf' }],
		},
	],
});
