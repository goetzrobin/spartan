import { RULE_NAME, rule } from '../overlay-explicit-state-types';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'export type BrnPopoverState = { kind: "closed"; reason: string | null } | { kind: "open"; owner: Owner };',
		'export interface BrnTypeaheadState { text: string; from: number; at: number | undefined }',
		'export interface BrnPopoverEvent { type: "hover-enter"; focus?: boolean }',
		'export interface BrnOptions { delay?: number }',
		'type ClosedState = Extract<BrnPopoverState, { kind: "closed" }>;',
		'export type FlagsState = { readonly [K in Keys]: boolean };',
	],
	invalid: [
		{
			code: 'export type BrnPopoverState = { kind: "closed"; pendingFocus?: boolean } | { kind: "open" };',
			errors: [{ messageId: 'optionalProperty', data: { property: 'pendingFocus', type: 'BrnPopoverState' } }],
		},
		{ code: 'export interface BrnMenuState { highlighted?: string }', errors: [{ messageId: 'optionalProperty' }] },
		{
			code: 'interface LocalState { a?: 1; b?: 2 }',
			errors: [{ messageId: 'optionalProperty' }, { messageId: 'optionalProperty' }],
		},
		{
			code: 'export type S = 1; export type HoverState = { owner: { trigger?: string } };',
			errors: [{ messageId: 'optionalProperty' }],
		},
		{
			code: 'export type DraftState = Partial<Full>;',
			errors: [{ messageId: 'partial', data: { type: 'DraftState', helper: 'Partial' } }],
		},
		{ code: 'export type LooseState = { [K in Keys]?: boolean };', errors: [{ messageId: 'partial' }] },
		{ code: 'export type LooseState = { [K in Keys]+?: boolean };', errors: [{ messageId: 'partial' }] },
	],
});
