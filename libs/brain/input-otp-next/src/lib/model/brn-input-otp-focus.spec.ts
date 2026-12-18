import type { BrnInputOtpContext, BrnInputOtpEvent, BrnInputOtpState } from './brn-input-otp-model';
import { nextBrnInputOtpState } from './brn-input-otp-steps';

const context: BrnInputOtpContext = {
	value: '123',
	length: 4,
	validationType: 'numeric',
	normalize: null,
	disabled: false,
	readonly: false,
	autoSubmit: true,
	autofocus: false,
	direction: 'ltr',
	android: false,
};

function run(events: readonly BrnInputOtpEvent<string, string>[], start: BrnInputOtpState<string>) {
	return events.reduce<{ state: BrnInputOtpState<string>; types: string[] }>(
		(acc, event) => {
			const step = nextBrnInputOtpState(acc.state, event, context);
			return { state: step.state, types: [...acc.types, ...step.commands.map((command) => command.type)] };
		},
		{ state: start, types: [] },
	);
}

describe('input otp focus moves', () => {
	const start: BrnInputOtpState<string> = {
		kind: 'idle',
		slots: ['s0', 's1', 's2', 's3'],
		focus: { kind: 'blurred' },
		composition: { kind: 'none' },
		pending: { kind: 'none' },
		refocus: { kind: 'none' },
		hiddenInput: { kind: 'collapsed' },
		hidden: { kind: 'absent' },
		hovered: false,
		pressed: false,
	};

	it('selects nothing when the focus it commanded arrives after focus left again', () => {
		const typed = run(
			[
				{
					type: 'slot-key-pressed',
					slot: 's1',
					key: { key: 'ArrowRight', ctrlKey: false, metaKey: false, altKey: false, fullSelection: true },
					cause: 'key',
				},
			],
			start,
		);
		expect(typed.types).toEqual(['focus-slot']);
		expect(typed.state.kind !== 'destroyed' && typed.state.focus).toEqual({ kind: 'moving', slot: 's2' });
		const settled = run(
			[
				{ type: 'slot-focused', slot: 's2' },
				{ type: 'slot-blurred', slot: 's2', inside: false },
			],
			typed.state,
		);
		expect(settled.types).toEqual([]);
		expect(settled.state.kind !== 'destroyed' && settled.state.focus).toEqual({ kind: 'blurred' });
	});

	it('still selects a slot that the user focused', () => {
		expect(run([{ type: 'slot-focused', slot: 's1' }], start).types).toEqual(['select-slot']);
	});

	it('selects a rejected character only in the slot that holds focus', () => {
		const typed = { type: 'slot-typed', slot: 's1', text: 'a', cause: 'input' } as const;
		expect(run([typed], start).types).toEqual(['emit-invalid', 'restore-slot']);
		expect(run([{ type: 'slot-focused', slot: 's1' }, typed], start).types).toEqual([
			'select-slot',
			'emit-invalid',
			'select-slot',
			'restore-slot',
		]);
	});
});
