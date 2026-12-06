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
] as const;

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
