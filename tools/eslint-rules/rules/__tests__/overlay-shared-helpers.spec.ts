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
			code: "import { brnOptionalId } from '@spartan-ng/brain/core'; const id = brnOptionalId(value);",
			options,
			filename: radio,
		},
		{
			code: "function brnOptionalId(value) { return value === null || value === '' ? undefined : value; }",
			options,
			filename: '/repo/libs/brain/core/src/helpers/optional.ts',
		},
		{
			code: "const id = value === null || value === '' ? undefined : other;",
			options,
			filename: radio,
		},
		{
			code: "const id = value === null || other === '' ? undefined : value;",
			options,
			filename: radio,
		},
		{
			code: 'const id = value === null || value === undefined ? undefined : value;',
			options,
			filename: radio,
		},
		{
			code: "const id = value === null || value === '' ? null : value;",
			options,
			filename: radio,
		},
		{
			code: "const id = value === null && value === '' ? undefined : value;",
			options,
			filename: radio,
		},
		{
			code: "const tabIndex = value === null || value === '' ? undefined : numberAttribute(value, -1);",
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
			code: "function optionalId(value) { return value === null || value === '' ? undefined : value; }",
			options,
			filename: '/repo/libs/brain/collapsible-next/src/lib/brn-collapsible-panel.ts',
			errors: [{ messageId: 'optionalId' }],
		},
		{
			code: "const id = '' === value || value === null ? undefined : value;",
			options,
			filename: radio,
			errors: [{ messageId: 'optionalId' }],
		},
		{
			code: "const id = raw.id === undefined || raw.id === null || raw.id === '' ? undefined : raw.id;",
			options,
			filename: radio,
			errors: [{ messageId: 'optionalId' }],
		},
	],
});
