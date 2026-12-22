import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RULE_NAME, rule } from '../overlay-shared-vocabulary';
import { run } from './tester';

const options = [
	{
		vocabularies: [
			{ name: 'BrnPointerType', importFrom: '@spartan-ng/brain/core', members: ['mouse', 'touch', 'pen'] },
			{
				name: 'BrnSide',
				importFrom: '@spartan-ng/brain/popover-next',
				members: ['top', 'right', 'bottom', 'left'],
				home: '/model/brn-side\\.ts$',
			},
		],
	},
];

run(RULE_NAME, rule, {
	valid: [
		{ code: "type Input = BrnPointerType | 'keyboard';", options },
		{ code: "type Two = 'mouse' | 'touch';", options },
		{ code: "type Other = 'open' | 'closed';", options },
		{ code: "const pointer: BrnPointerType = 'mouse';", options },
		{
			code: "export type BrnSide = 'top' | 'right' | 'bottom' | 'left';",
			options,
			filename: '/repo/model/brn-side.ts',
		},
	],
	invalid: [
		{ code: "type PointerInput = 'mouse' | 'touch' | 'pen';", options, errors: [{ messageId: 'spelledOut' }] },
		{
			code: "type Input = 'pen' | 'keyboard' | 'mouse' | 'touch';",
			options,
			errors: [{ messageId: 'spelledOut' }],
		},
		{
			code: "class A { private readonly _last: 'mouse' | 'touch' | 'pen' = 'mouse'; }",
			options,
			errors: [{ messageId: 'spelledOut' }],
		},
		{
			code: "function f(event: PointerEvent): 'mouse' | 'touch' | 'pen' { return 'mouse'; }",
			options,
			errors: [{ messageId: 'spelledOut' }],
		},
		{
			code: "type Side = 'top' | 'right' | 'bottom' | 'left';",
			options,
			filename: '/repo/lib/other.ts',
			errors: [{ messageId: 'spelledOut' }],
		},
	],
});

const registry: unknown = JSON.parse(
	readFileSync(path.join(__dirname, '../../../ratchet/shared-vocabulary.json'), 'utf8'),
);
const registered = [{ vocabularies: registry }];
const radioViews = '/repo/libs/brain/radio-group-next/src/lib/model/brn-radio-views.ts';

run(`${RULE_NAME} (registry)`, rule, {
	valid: [
		{
			code: "export type BrnControlValidity = 'none' | 'valid' | 'invalid';",
			options: registered,
			filename: '/repo/libs/brain/core/pure/src/control-validity.ts',
		},
		{
			code: "import type { BrnControlValidity } from '@spartan-ng/brain/core'; type V = BrnControlValidity;",
			options: registered,
			filename: radioViews,
		},
		{ code: "type Verdict = 'valid' | 'invalid';", options: registered, filename: radioViews },
	],
	invalid: [
		{
			code: "export type BrnRadioValidity = 'none' | 'valid' | 'invalid';",
			options: registered,
			filename: radioViews,
			errors: [{ messageId: 'spelledOut' }],
		},
		{
			code: "function validityOf(valid: boolean): 'invalid' | 'valid' | 'none' { return valid ? 'valid' : 'none'; }",
			options: registered,
			filename: '/repo/libs/brain/input-otp-next/src/lib/model/brn-input-otp-views.ts',
			errors: [{ messageId: 'spelledOut' }],
		},
	],
});
