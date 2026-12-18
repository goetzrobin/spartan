import type {
	BrnInputOtpContext,
	BrnInputOtpEvent,
	BrnInputOtpKey,
	BrnInputOtpLive,
	BrnInputOtpState,
} from './brn-input-otp-model';
import { nextBrnInputOtpState } from './brn-input-otp-steps';

export interface OtpColumn {
	readonly event: BrnInputOtpEvent<string, string>;
	readonly context?: Partial<BrnInputOtpContext>;
}

const SLOTS = ['s0', 's1', 's2', 's3'] as const;

export const otpContext: BrnInputOtpContext = {
	value: '12',
	length: 4,
	validationType: 'numeric',
	normalize: null,
	disabled: false,
	readonly: false,
	autoSubmit: false,
	autofocus: false,
	direction: 'ltr',
	android: false,
};

const live: BrnInputOtpLive<string> = {
	slots: SLOTS,
	focus: { kind: 'blurred' },
	composition: { kind: 'none' },
	pending: { kind: 'none' },
	refocus: { kind: 'none' },
	hiddenInput: { kind: 'collapsed' },
	hidden: { kind: 'absent' },
	hovered: false,
	pressed: false,
};

export const otpStarts = {
	idle: { kind: 'idle', ...live },
	rendered: { kind: 'rendered', ...live },
	'rendered/focused': { kind: 'rendered', ...live, focus: { kind: 'focused', slot: 's1' } },
	'rendered/composing': {
		kind: 'rendered',
		...live,
		focus: { kind: 'focused', slot: 's2' },
		composition: { kind: 'composing', slot: 's2', text: '' },
	},
	'rendered/awaiting': {
		kind: 'rendered',
		...live,
		focus: { kind: 'focused', slot: 's1' },
		pending: { kind: 'awaiting', value: '12', focus: 2, complete: 'none' },
	},
	'rendered/moving': { kind: 'rendered', ...live, focus: { kind: 'moving', slot: 's2' } },
	'rendered/hidden': { kind: 'rendered', ...live, hidden: { kind: 'present', input: 'h0' } },
	'rendered/pointer': { kind: 'rendered', ...live, hovered: true, pressed: true },
	'rendered/refocusing': {
		kind: 'rendered',
		...live,
		focus: { kind: 'focused', slot: 's3' },
		refocus: { kind: 'awaiting-render' },
	},
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnInputOtpState<string>>;

function key(name: string, extra: Partial<BrnInputOtpKey> = {}): BrnInputOtpKey {
	return { key: name, ctrlKey: false, metaKey: false, altKey: false, fullSelection: false, ...extra };
}

export const otpColumns = {
	'slot-added': { event: { type: 'slot-added', slot: 's4', index: 1 } },
	'slot-added/known': { event: { type: 'slot-added', slot: 's1', index: 0 } },
	'slot-removed': { event: { type: 'slot-removed', slot: 's1' } },
	'slot-removed/unknown': { event: { type: 'slot-removed', slot: 's9' } },
	'slot-pressed': { event: { type: 'slot-pressed', slot: 's3', prevented: false } },
	'slot-pressed/prevented': { event: { type: 'slot-pressed', slot: 's3', prevented: true } },
	'slot-pressed/disabled': {
		event: { type: 'slot-pressed', slot: 's3', prevented: false },
		context: { disabled: true },
	},
	'slot-focused': { event: { type: 'slot-focused', slot: 's0' } },
	'slot-focused/later': { event: { type: 'slot-focused', slot: 's3' } },
	'slot-focused/moved': { event: { type: 'slot-focused', slot: 's2' } },
	'slot-focused/disabled': {
		event: { type: 'slot-focused', slot: 's0' },
		context: { disabled: true },
	},
	'slot-blurred': { event: { type: 'slot-blurred', slot: 's1', inside: false } },
	'slot-blurred/inside': { event: { type: 'slot-blurred', slot: 's1', inside: true } },
	'slot-typed': { event: { type: 'slot-typed', slot: 's2', text: '3', cause: 'input' } },
	'slot-typed/many': { event: { type: 'slot-typed', slot: 's2', text: '3456', cause: 'input' } },
	'slot-typed/invalid': { event: { type: 'slot-typed', slot: 's1', text: 'a', cause: 'input' } },
	'slot-typed/cleared': { event: { type: 'slot-typed', slot: 's1', text: '', cause: 'input' } },
	'slot-typed/completing': {
		event: { type: 'slot-typed', slot: 's3', text: '4', cause: 'input' },
		context: { value: '123' },
	},
	'slot-typed/readonly': {
		event: { type: 'slot-typed', slot: 's2', text: '3', cause: 'input' },
		context: { readonly: true },
	},
	'slot-pasted': {
		event: { type: 'slot-pasted', slot: 's0', clipboard: { kind: 'text', text: '9 8-7' }, cause: 'paste' },
	},
	'slot-pasted/unreadable': {
		event: { type: 'slot-pasted', slot: 's0', clipboard: { kind: 'unreadable' }, cause: 'paste' },
	},
	'slot-pasted/empty': {
		event: { type: 'slot-pasted', slot: 's0', clipboard: { kind: 'text', text: '' }, cause: 'paste' },
	},
	'slot-pasted/same-complete': {
		event: { type: 'slot-pasted', slot: 's0', clipboard: { kind: 'text', text: '1234' }, cause: 'paste' },
		context: { value: '1234', autoSubmit: true },
	},
	'slot-pasted/disabled': {
		event: { type: 'slot-pasted', slot: 's0', clipboard: { kind: 'text', text: '9' }, cause: 'paste' },
		context: { disabled: true },
	},
	'slot-key-pressed': { event: { type: 'slot-key-pressed', slot: 's1', key: key('ArrowRight'), cause: 'key' } },
	'slot-key-pressed/rtl': {
		event: { type: 'slot-key-pressed', slot: 's1', key: key('ArrowRight'), cause: 'key' },
		context: { direction: 'rtl' },
	},
	'slot-key-pressed/end': { event: { type: 'slot-key-pressed', slot: 's0', key: key('End'), cause: 'key' } },
	'slot-key-pressed/boundary': {
		event: { type: 'slot-key-pressed', slot: 's1', key: key('ArrowRight', { ctrlKey: true }), cause: 'key' },
	},
	'slot-key-pressed/backspace': {
		event: { type: 'slot-key-pressed', slot: 's1', key: key('Backspace'), cause: 'key' },
	},
	'slot-key-pressed/backspace-empty': {
		event: { type: 'slot-key-pressed', slot: 's2', key: key('Backspace'), cause: 'key' },
	},
	'slot-key-pressed/clear': {
		event: { type: 'slot-key-pressed', slot: 's1', key: key('Backspace', { metaKey: true }), cause: 'key' },
	},
	'slot-key-pressed/delete': { event: { type: 'slot-key-pressed', slot: 's0', key: key('Delete'), cause: 'key' } },
	'slot-key-pressed/same': {
		event: { type: 'slot-key-pressed', slot: 's1', key: key('2', { fullSelection: true }), cause: 'key' },
	},
	'slot-key-pressed/other': { event: { type: 'slot-key-pressed', slot: 's1', key: key('Tab'), cause: 'key' } },
	'slot-key-pressed/readonly': {
		event: { type: 'slot-key-pressed', slot: 's1', key: key('Delete'), cause: 'key' },
		context: { readonly: true },
	},
	'slot-key-pressed/disabled': {
		event: { type: 'slot-key-pressed', slot: 's1', key: key('ArrowUp'), cause: 'key' },
		context: { disabled: true },
	},
	'composition-started': { event: { type: 'composition-started', slot: 's2' } },
	'composition-started/android': { event: { type: 'composition-started', slot: 's2' }, context: { android: true } },
	'composition-ended': { event: { type: 'composition-ended', slot: 's2', text: '34', cause: 'compose' } },
	'composition-ended/disabled': {
		event: { type: 'composition-ended', slot: 's2', text: '34', cause: 'compose' },
		context: { disabled: true },
	},
	'hidden-input-added': { event: { type: 'hidden-input-added', input: 'h0' } },
	'hidden-input-removed': { event: { type: 'hidden-input-removed', input: 'h0' } },
	'hidden-input-focused': { event: { type: 'hidden-input-focused' } },
	'hidden-input-invalid': { event: { type: 'hidden-input-invalid' } },
	'hidden-input-typed': { event: { type: 'hidden-input-typed', text: '1234', prevented: false, cause: 'autofill' } },
	'hidden-input-typed/prevented': {
		event: { type: 'hidden-input-typed', text: '1234', prevented: true, cause: 'autofill' },
	},
	'proposal-settled': { event: { type: 'proposal-settled', taken: true, value: '123', focus: 3, complete: 'none' } },
	'proposal-settled/refused': {
		event: { type: 'proposal-settled', taken: false, value: '123', focus: 3, complete: 'none' },
	},
	'value-changed': { event: { type: 'value-changed' } },
	'value-changed/shrunk': { event: { type: 'value-changed' }, context: { value: '' } },
	'render-passed': { event: { type: 'render-passed' }, context: { value: '' } },
	'disabled-changed': { event: { type: 'disabled-changed' }, context: { disabled: true } },
	'disabled-changed/enabled': { event: { type: 'disabled-changed' } },
	'length-changed': { event: { type: 'length-changed' }, context: { length: 6 } },
	'pointer-entered': { event: { type: 'pointer-entered' } },
	'pointer-left': { event: { type: 'pointer-left' } },
	'pointer-pressed': { event: { type: 'pointer-pressed' } },
	'pointer-released': { event: { type: 'pointer-released' } },
	'pointer-cancelled': { event: { type: 'pointer-cancelled' } },
	rendered: { event: { type: 'rendered' } },
	'rendered/autofocus': { event: { type: 'rendered' }, context: { autofocus: true } },
	'focus-requested': { event: { type: 'focus-requested' } },
	destroyed: { event: { type: 'destroyed' } },
} satisfies Record<string, OtpColumn>;

export type OtpRow = keyof typeof otpStarts;
export type OtpColumnName = keyof typeof otpColumns;

function summary(state: BrnInputOtpState<string>): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'idle':
		case 'rendered': {
			const focus =
				state.focus.kind === 'blurred'
					? 'none'
					: `${state.focus.kind === 'moving' ? 'moving to ' : ''}${state.focus.slot}`;
			const composing =
				state.composition.kind === 'composing' ? `${state.composition.slot}:${state.composition.text}` : 'none';
			const pending =
				state.pending.kind === 'awaiting'
					? `${state.pending.value}>${state.pending.focus ?? 'none'}:${state.pending.complete}`
					: 'none';
			const pointer = `${state.hovered ? 'hover' : '-'}${state.pressed ? ' press' : ''}`;
			const refocus = state.refocus.kind === 'awaiting-render' ? ' | refocus after render' : '';
			const grown = state.hiddenInput.kind === 'grown' ? ' | hidden input grown' : '';
			const hidden = state.hidden.kind === 'present' ? ` | hidden ${state.hidden.input}` : '';
			return `${state.kind} | slots ${state.slots.join(',')} | focus ${focus} | composing ${composing} | pending ${pending} | ${pointer}${refocus}${grown}${hidden}`;
		}
	}
}

export function otpRowOf(state: BrnInputOtpState<string>): string {
	switch (state.kind) {
		case 'destroyed':
		case 'idle': {
			return state.kind;
		}
		case 'rendered': {
			if (state.refocus.kind === 'awaiting-render') return 'rendered/refocusing';
			if (state.composition.kind === 'composing') return 'rendered/composing';
			if (state.pending.kind === 'awaiting') return 'rendered/awaiting';
			if (state.hovered || state.pressed) return 'rendered/pointer';
			if (state.focus.kind === 'moving') return 'rendered/moving';
			if (state.hidden.kind === 'present') return 'rendered/hidden';
			return state.focus.kind === 'focused' ? 'rendered/focused' : 'rendered';
		}
	}
}

export function otpOutcomeOf(row: OtpRow, column: OtpColumnName): string {
	const sent: OtpColumn = otpColumns[column];
	const step = nextBrnInputOtpState(otpStarts[row], sent.event, { ...otpContext, ...sent.context });
	return [summary(step.state), step.result.decision, JSON.stringify(step.commands)].join(' | ');
}
