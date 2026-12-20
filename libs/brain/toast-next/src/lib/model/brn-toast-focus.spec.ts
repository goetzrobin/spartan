import { describe, expect, it } from 'vitest';
import {
	BRN_TOAST_FOCUS_NONE,
	type BrnToastCloseObservation,
	type BrnToastFocusEvent,
	type BrnToastFocusState,
	type BrnToastFocusStep,
	type BrnToastPressFocus,
	brnToastFocusOrigin,
	brnToastFocusUpdate,
	brnToastPointerOrigin,
} from './brn-toast-focus';

const closing: BrnToastCloseObservation = { kind: 'pointer-focus-in-closing' };

const columns: Record<BrnToastFocusEvent<string>['type'], BrnToastFocusEvent<string>> = {
	'entered-by-f6': { type: 'entered-by-f6', origin: 'button' },
	'focus-restored': { type: 'focus-restored' },
	'no-candidate-left': { type: 'no-candidate-left' },
	'viewport-pressed': { type: 'viewport-pressed', focus: { kind: 'outside', origin: 'link' } },
	'close-observed': { type: 'close-observed', observation: closing, closed: 'a', candidates: ['b'] },
};

const presses: Record<BrnToastPressFocus<string>['kind'], BrnToastPressFocus<string>> = {
	outside: { kind: 'outside', origin: 'link' },
	nowhere: { kind: 'nowhere' },
	'inside-visible': { kind: 'inside-visible' },
	'inside-pointer': { kind: 'inside-pointer' },
};

const observations: Record<BrnToastCloseObservation['kind'], BrnToastCloseObservation> = {
	'focus-elsewhere': { kind: 'focus-elsewhere' },
	'visible-focus': { kind: 'visible-focus' },
	'pointer-focus-in-closing': closing,
	'pointer-focus-in-other': { kind: 'pointer-focus-in-other' },
};

const rows: readonly BrnToastFocusState<string>[] = [
	BRN_TOAST_FOCUS_NONE,
	{ f6: { kind: 'visiting', origin: 'input' }, pointer: { kind: 'none' } },
	{ f6: { kind: 'none' }, pointer: { kind: 'pressed', origin: 'select' } },
	{ f6: { kind: 'visiting', origin: 'input' }, pointer: { kind: 'pressed', origin: 'select' } },
];

function describeStep(step: BrnToastFocusStep<string>): string {
	const origins = `${brnToastFocusOrigin(step.state) ?? '-'}/${brnToastPointerOrigin(step.state) ?? '-'}`;
	const commands = step.commands.map((command) => {
		switch (command.type) {
			case 'focus-next':
				return `next:${command.closed ?? 'all'}>${command.candidates.join('>')}`;
			case 'return-focus':
				return `return:${command.origin}`;
			case 'restore-f6-origin':
				return `restore-f6:${command.origin}`;
		}
	});
	return `${origins} [${commands.join(', ')}]`;
}

describe('BrnToast focus transition table', () => {
	it('decides every event for every pair of F6 and pointer origins', () => {
		const table = rows.map((state) =>
			Object.values(columns).map((event) => describeStep(brnToastFocusUpdate(state, event))),
		);
		expect(table).toEqual([
			['button/- []', '-/- []', '-/- []', '-/link []', '-/- []'],
			['button/- []', '-/- []', 'input/- [restore-f6:input]', 'input/link []', 'input/- [restore-f6:input]'],
			['button/select []', '-/select []', '-/select []', '-/link []', '-/- [return:select]'],
			['button/select []', '-/select []', 'input/select [restore-f6:input]', 'input/link []', '-/- [return:select]'],
		]);
	});

	it('remembers the pointer origin only for a press from outside, and forgets it for keyboard focus inside', () => {
		const table = rows.map((state) =>
			Object.values(presses).map((focus) =>
				describeStep(brnToastFocusUpdate(state, { type: 'viewport-pressed', focus })),
			),
		);
		expect(table).toEqual([
			['-/link []', '-/- []', '-/- []', '-/- []'],
			['input/link []', 'input/- []', 'input/- []', 'input/- []'],
			['-/link []', '-/- []', '-/- []', '-/select []'],
			['input/link []', 'input/- []', 'input/- []', 'input/select []'],
		]);
	});

	it('decides where focus goes when a toast closes, for every observation and pair of origins', () => {
		const table = rows.map((state) =>
			Object.values(observations).map((observation) =>
				describeStep(
					brnToastFocusUpdate(state, { type: 'close-observed', observation, closed: 'a', candidates: ['b'] }),
				),
			),
		);
		expect(table).toEqual([
			['-/- []', '-/- [next:a>b]', '-/- []', '-/- []'],
			['input/- []', 'input/- [next:a>b]', 'input/- [restore-f6:input]', 'input/- []'],
			['-/select []', '-/select [next:a>b]', '-/- [return:select]', '-/select []'],
			['input/select []', 'input/select [next:a>b]', '-/- [return:select]', 'input/select []'],
		]);
	});
});
