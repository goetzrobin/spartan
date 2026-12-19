import { describe, expect, it } from 'vitest';
import {
	BRN_TOAST_FOCUS_NONE,
	type BrnToastFocusEvent,
	type BrnToastFocusState,
	type BrnToastPressFocus,
	brnToastFocusOrigin,
	brnToastFocusUpdate,
	brnToastPointerOrigin,
} from './brn-toast-focus';

const columns: Record<BrnToastFocusEvent<string>['type'], BrnToastFocusEvent<string>> = {
	'entered-by-f6': { type: 'entered-by-f6', origin: 'button' },
	'focus-restored': { type: 'focus-restored' },
	'viewport-pressed': { type: 'viewport-pressed', focus: { kind: 'outside', origin: 'link' } },
	'pointer-origin-taken': { type: 'pointer-origin-taken' },
};

const presses: Record<BrnToastPressFocus<string>['kind'], BrnToastPressFocus<string>> = {
	outside: { kind: 'outside', origin: 'link' },
	nowhere: { kind: 'nowhere' },
	'inside-visible': { kind: 'inside-visible' },
	'inside-pointer': { kind: 'inside-pointer' },
};

const rows: readonly BrnToastFocusState<string>[] = [
	BRN_TOAST_FOCUS_NONE,
	{ f6: { kind: 'visiting', origin: 'input' }, pointer: { kind: 'none' } },
	{ f6: { kind: 'none' }, pointer: { kind: 'pressed', origin: 'select' } },
	{ f6: { kind: 'visiting', origin: 'input' }, pointer: { kind: 'pressed', origin: 'select' } },
];

function origins(state: BrnToastFocusState<string>): readonly [string | null, string | null] {
	return [brnToastFocusOrigin(state), brnToastPointerOrigin(state)];
}

describe('BrnToast focus transition table', () => {
	it('decides every event for every pair of F6 and pointer origins', () => {
		const table = rows.map((state) =>
			Object.values(columns).map((event) => origins(brnToastFocusUpdate(state, event))),
		);
		expect(table).toEqual([
			[
				['button', null],
				[null, null],
				[null, 'link'],
				[null, null],
			],
			[
				['button', null],
				[null, null],
				['input', 'link'],
				['input', null],
			],
			[
				['button', 'select'],
				[null, 'select'],
				[null, 'link'],
				[null, null],
			],
			[
				['button', 'select'],
				[null, 'select'],
				['input', 'link'],
				['input', null],
			],
		]);
	});

	it('remembers the pointer origin only for a press from outside, and forgets it for keyboard focus inside', () => {
		const table = rows.map((state) =>
			Object.values(presses).map(
				(focus) => origins(brnToastFocusUpdate(state, { type: 'viewport-pressed', focus }))[1],
			),
		);
		expect(table).toEqual([
			['link', null, null, null],
			['link', null, null, null],
			['link', null, null, 'select'],
			['link', null, null, 'select'],
		]);
	});
});
