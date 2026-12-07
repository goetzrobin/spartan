import { RULE_NAME, rule } from '../overlay-branded-units';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'type HoverEnter = { readonly type: "hover-enter"; readonly delay: BrnMs };',
		'interface Settings { readonly sideOffset: BrnPx; readonly closeDelay: BrnMs | null }',
		'interface Typeahead { readonly from: number; readonly match: number; readonly at: number }',
		'interface List { readonly items: number; readonly count: number }',
		'interface Copy { readonly delayLabel: string; readonly timeoutKind: "short" | "long" }',
		'function wait(ms: number, closeDelay: number) { return ms + closeDelay; }',
		'class Timer { readonly closeDelay: number = 0; }',
	],
	invalid: [
		{
			code: 'type Event = { type: "hover-leave"; closeDelay: number };',
			errors: [{ messageId: 'rawUnit', data: { name: 'closeDelay' } }],
		},
		{
			code: 'type Command = { type: "start-timer"; ms: number } | { type: "hover-move"; delay: number };',
			errors: [
				{ messageId: 'rawUnit', data: { name: 'ms' } },
				{ messageId: 'rawUnit', data: { name: 'delay' } },
			],
		},
		{
			code: 'interface Settings { readonly sideOffset: number; readonly alignOffset: number | null }',
			errors: [{ messageId: 'rawUnit' }, { messageId: 'rawUnit' }],
		},
		{
			code: 'interface Times { readonly openTimeout: number; readonly exitDuration?: number; readonly resetMs: number; readonly gapPx: number }',
			errors: [{ messageId: 'rawUnit' }, { messageId: 'rawUnit' }, { messageId: 'rawUnit' }, { messageId: 'rawUnit' }],
		},
		{
			code: 'type Nested = { readonly hover: { readonly duration: number } };',
			errors: [{ messageId: 'rawUnit', data: { name: 'duration' } }],
		},
		{ code: "type Quoted = { 'openDelay': number };", errors: [{ messageId: 'rawUnit' }] },
	],
});
