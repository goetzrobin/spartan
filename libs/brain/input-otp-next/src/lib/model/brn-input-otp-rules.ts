import {
	BRN_INPUT_OTP_ACCEPTED,
	brnInputOtpCompleted,
	brnInputOtpFocusAt,
	type BrnInputOtpLiveState,
	brnInputOtpStay,
} from './brn-input-otp-entry';
import type { BrnInputOtpCommand, BrnInputOtpContext, BrnInputOtpEvent, BrnInputOtpStep } from './brn-input-otp-model';

type Live<Slot> = BrnInputOtpLiveState<Slot>;
type Command<Slot, Cause> = BrnInputOtpCommand<Slot, Cause>;
type SlotEvent<Slot, Cause> = Extract<BrnInputOtpEvent<Slot, Cause>, { readonly type: 'slot-added' | 'slot-removed' }>;

export function brnInputOtpEntryLocked(context: BrnInputOtpContext): boolean {
	return context.disabled || context.readonly;
}

export function brnInputOtpValidLength(length: number): boolean {
	return Number.isInteger(length) && length > 0;
}

export function brnInputOtpChecks<Slot, Cause>(
	state: Live<Slot>,
	context: BrnInputOtpContext,
): readonly Command<Slot, Cause>[] {
	if (!brnInputOtpValidLength(context.length)) return [{ type: 'warn', warning: 'invalid-length' }];
	const count = state.slots.length;
	return count !== 0 && count !== context.length ? [{ type: 'warn', warning: 'slot-count' }] : [];
}

function focusOf<Slot>(state: Live<Slot>): number {
	switch (state.focus.kind) {
		case 'blurred': {
			return -1;
		}
		case 'focused': {
			return state.slots.indexOf(state.focus.slot);
		}
	}
}

export function brnInputOtpSettled<Slot, Cause>(
	state: Live<Slot>,
	context: BrnInputOtpContext,
): BrnInputOtpStep<Slot, Cause> {
	const next: Live<Slot> = { ...state, pending: { kind: 'none' } };
	const pending = state.pending;
	const matched = pending.kind === 'awaiting' && pending.value === context.value;
	const focus = matched && pending.focus !== null ? brnInputOtpFocusAt<Slot, Cause>(next, pending.focus) : [];
	const shrunk =
		focusOf(state) > context.value.length ? brnInputOtpFocusAt<Slot, Cause>(next, context.value.length) : [];
	const complete =
		matched && pending.complete !== 'none'
			? brnInputOtpCompleted<Slot, Cause>(context.value, pending.complete, context)
			: [];
	const commands = [...focus, ...shrunk, ...complete];
	if (commands.length === 0 && pending.kind === 'none') return brnInputOtpStay(state);
	return { state: next, commands, result: BRN_INPUT_OTP_ACCEPTED };
}

export function brnInputOtpSlotsChanged<Slot, Cause>(
	state: Live<Slot>,
	event: SlotEvent<Slot, Cause>,
): BrnInputOtpStep<Slot, Cause> {
	switch (event.type) {
		case 'slot-added': {
			if (state.slots.includes(event.slot)) return brnInputOtpStay(state);
			const index = Math.min(Math.max(event.index, 0), state.slots.length);
			const slots = [...state.slots.slice(0, index), event.slot, ...state.slots.slice(index)];
			return { state: { ...state, slots }, commands: [], result: BRN_INPUT_OTP_ACCEPTED };
		}
		case 'slot-removed': {
			if (!state.slots.includes(event.slot)) return brnInputOtpStay(state);
			const slots = state.slots.filter((slot) => slot !== event.slot);
			const lost = state.focus.kind === 'focused' && state.focus.slot === event.slot;
			const composing = state.composition.kind === 'composing' && state.composition.slot === event.slot;
			return {
				state: {
					...state,
					slots,
					focus: lost ? { kind: 'blurred' } : state.focus,
					composition: composing ? { kind: 'none' } : state.composition,
				},
				commands: [],
				result: BRN_INPUT_OTP_ACCEPTED,
			};
		}
	}
}
