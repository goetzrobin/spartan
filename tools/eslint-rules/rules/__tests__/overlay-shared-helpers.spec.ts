import { RULE_NAME, rule } from '../overlay-shared-helpers';
import { run } from './tester';

const options = [{ home: ['/libs/brain/core/src/'] }];
const radio = '/repo/libs/brain/radio-group-next/src/lib/brn-radio-group-dom.ts';
const core = '/repo/libs/brain/core/src/helpers/focus-stays-inside.ts';
const optionalBooleanHome = '/repo/libs/brain/core/src/helpers/optional-boolean.ts';
const choice = '/repo/libs/brain/questionnaire-next/src/lib/brn-questionnaire-choice.ts';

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
			code: "import { brnOptionalBoolean } from '@spartan-ng/brain/core'; const open = input(undefined, { transform: brnOptionalBoolean });",
			options,
			filename: choice,
		},
		{
			code: 'const flag = (value) => (value === undefined || value === null ? undefined : booleanAttribute(value));',
			options,
			filename: optionalBooleanHome,
		},
		{
			code: 'const flag = (value) => (value === undefined || value === null ? undefined : booleanAttribute(other));',
			options,
			filename: choice,
		},
		{
			code: 'const flag = (value) => (value === undefined || value === null ? false : booleanAttribute(value));',
			options,
			filename: choice,
		},
		{
			code: 'const flag = (value) => (value === undefined || value === null ? undefined : numberAttribute(value));',
			options,
			filename: choice,
		},
		{
			code: "const flag = (value) => value === '' || booleanAttribute(value);",
			options,
			filename: choice,
		},
		{
			code: 'const flag = (value) => value !== undefined && other !== null && booleanAttribute(value);',
			options,
			filename: choice,
		},
		{
			code: 'const flag = (value) => (value === undefined || other === null ? undefined : booleanAttribute(value));',
			options,
			filename: choice,
		},
		{
			code: 'const flag = (value) => value === undefined && booleanAttribute(value);',
			options,
			filename: choice,
		},
	],
	invalid: [
		{
			code: 'const flag = (value) => (value === undefined || value === null ? undefined : booleanAttribute(value));',
			options,
			filename: choice,
			errors: [{ messageId: 'optionalBoolean' }],
		},
		{
			code: 'function flag(value: unknown) { return value == null ? undefined : booleanAttribute(value); }',
			options,
			filename: '/repo/libs/brain/toast-next/src/lib/brn-toast-positioner.ts',
			errors: [{ messageId: 'optionalBoolean' }],
		},
		{
			code: 'const flag = (value) => (value !== null && value !== undefined ? booleanAttribute(value) : undefined);',
			options,
			filename: choice,
			errors: [{ messageId: 'optionalBoolean' }],
		},
		{
			code: 'const flag = (value) => value === undefined || value === null || booleanAttribute(value);',
			options,
			filename: '/repo/libs/brain/questionnaire-next/src/lib/brn-questionnaire.ts',
			errors: [{ messageId: 'booleanOrTrue' }],
		},
		{
			code: 'const flag = (value: unknown): boolean => value !== undefined && value !== null && booleanAttribute(value);',
			options,
			filename: choice,
			errors: [{ messageId: 'booleanAttribute' }],
		},
		{
			code: 'input(false, { transform: (value: unknown) => null != value && booleanAttribute(value) });',
			options,
			filename: '/repo/libs/brain/questionnaire-next/src/lib/brn-questionnaire-skip.ts',
			errors: [{ messageId: 'booleanAttribute' }],
		},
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
	],
});
