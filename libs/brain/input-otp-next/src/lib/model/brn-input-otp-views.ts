import type { BrnInputOtpState } from './brn-input-otp-model';
import { brnInputOtpCharAt } from './brn-input-otp-value';

export type BrnInputOtpMark = '' | null;
export type BrnInputOtpValidity = 'none' | 'valid' | 'invalid';

export interface BrnInputOtpFacts {
	readonly value: string;
	readonly length: number;
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly required: boolean;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly validity: BrnInputOtpValidity;
}

export interface BrnInputOtpMarks {
	readonly complete: BrnInputOtpMark;
	readonly disabled: BrnInputOtpMark;
	readonly readonly: BrnInputOtpMark;
	readonly required: BrnInputOtpMark;
	readonly touched: BrnInputOtpMark;
	readonly dirty: BrnInputOtpMark;
	readonly filled: BrnInputOtpMark;
	readonly focused: BrnInputOtpMark;
	readonly valid: BrnInputOtpMark;
	readonly invalid: BrnInputOtpMark;
	readonly spartanInvalid: 'true' | null;
}

export interface BrnInputOtpRootMarks extends BrnInputOtpMarks {
	readonly hover: BrnInputOtpMark;
	readonly press: BrnInputOtpMark;
}

export interface BrnInputOtpSlotMarks extends BrnInputOtpMarks {
	readonly active: BrnInputOtpMark;
	readonly caret: BrnInputOtpMark;
	readonly placeholder: BrnInputOtpMark;
}

const NO_SLOT = -1;

function mark(present: boolean): BrnInputOtpMark {
	return present ? '' : null;
}

export function brnInputOtpValidity(valid: boolean | null, invalid: boolean): BrnInputOtpValidity {
	if (invalid) return 'invalid';
	return valid === true ? 'valid' : 'none';
}

export function brnInputOtpFocused<Slot>(state: BrnInputOtpState<Slot>): Slot | null {
	switch (state.kind) {
		case 'destroyed': {
			return null;
		}
		case 'idle':
		case 'rendered': {
			return state.focus.kind === 'blurred' ? null : state.focus.slot;
		}
	}
}

export function brnInputOtpSlotIndex<Slot>(state: BrnInputOtpState<Slot>, slot: Slot): number {
	switch (state.kind) {
		case 'destroyed': {
			return NO_SLOT;
		}
		case 'idle':
		case 'rendered': {
			return state.slots.indexOf(slot);
		}
	}
}

export function brnInputOtpSlotCount<Slot>(state: BrnInputOtpState<Slot>): number {
	switch (state.kind) {
		case 'destroyed': {
			return 0;
		}
		case 'idle':
		case 'rendered': {
			return state.slots.length;
		}
	}
}

export function brnInputOtpActiveIndex<Slot>(state: BrnInputOtpState<Slot>, value: string, length: number): number {
	const focused = brnInputOtpFocused(state);
	if (focused === null) return Math.min(value.length, length - 1);
	return Math.min(brnInputOtpSlotIndex(state, focused), Math.max(length - 1, 0));
}

export function brnInputOtpSlotText<Slot>(state: BrnInputOtpState<Slot>, slot: Slot, value: string): string {
	switch (state.kind) {
		case 'destroyed': {
			return '';
		}
		case 'idle':
		case 'rendered': {
			const composing = state.composition.kind === 'composing' && state.composition.slot === slot;
			if (composing) return state.composition.text;
			return brnInputOtpCharAt(value, state.slots.indexOf(slot));
		}
	}
}

function marks(facts: BrnInputOtpFacts, filled: boolean, focused: boolean): BrnInputOtpMarks {
	return {
		complete: mark(facts.value.length === facts.length),
		disabled: mark(facts.disabled),
		readonly: mark(facts.readonly),
		required: mark(facts.required),
		touched: mark(facts.touched),
		dirty: mark(facts.dirty),
		filled: mark(filled),
		focused: mark(focused),
		valid: mark(facts.validity === 'valid'),
		invalid: mark(facts.validity === 'invalid'),
		spartanInvalid: facts.validity === 'invalid' ? 'true' : null,
	};
}

export function brnInputOtpRootMarks<Slot>(
	state: BrnInputOtpState<Slot>,
	facts: BrnInputOtpFacts,
): BrnInputOtpRootMarks {
	const live = state.kind !== 'destroyed';
	return {
		...marks(facts, facts.value !== '', brnInputOtpFocused(state) !== null),
		hover: mark(live && state.hovered),
		press: mark(live && state.pressed),
	};
}

export function brnInputOtpSlotMarks<Slot>(
	state: BrnInputOtpState<Slot>,
	slot: Slot,
	facts: BrnInputOtpFacts,
	placeholder: boolean,
): BrnInputOtpSlotMarks {
	const index = brnInputOtpSlotIndex(state, slot);
	const filled = brnInputOtpCharAt(facts.value, index) !== '';
	const focused = brnInputOtpFocused(state);
	return {
		...marks(facts, filled, focused !== null),
		active: mark(focused === slot),
		caret: mark(focused === slot && !filled),
		placeholder: mark(placeholder && !filled),
	};
}

export function brnInputOtpSlotTabIndex<Slot>(
	state: BrnInputOtpState<Slot>,
	slot: Slot,
	value: string,
	length: number,
): number {
	return brnInputOtpActiveIndex(state, value, length) === brnInputOtpSlotIndex(state, slot) ? 0 : -1;
}

export function brnInputOtpHiddenInputGrown<Slot>(state: BrnInputOtpState<Slot>): boolean {
	switch (state.kind) {
		case 'destroyed': {
			return false;
		}
		case 'idle':
		case 'rendered': {
			return state.hiddenInput.kind === 'grown';
		}
	}
}

export function brnInputOtpHiddenInput<Slot>(state: BrnInputOtpState<Slot>): Slot | null {
	switch (state.kind) {
		case 'destroyed': {
			return null;
		}
		case 'idle':
		case 'rendered': {
			return state.hidden.kind === 'present' ? state.hidden.input : null;
		}
	}
}
