import {
	BRN_INPUT_OTP_ACCEPTED,
	brnInputOtpCompleted,
	brnInputOtpFocusAt,
	brnInputOtpFocusedSlot,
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
	const [length, count] = [context.length, state.slots.length];
	if (!brnInputOtpValidLength(length)) return [{ type: 'warn', warning: 'invalid-length', length, count }];
	return count !== 0 && count !== length ? [{ type: 'warn', warning: 'slot-count', length, count }] : [];
}

function focusOf<Slot>(state: Live<Slot>): number {
	switch (state.focus.kind) {
		case 'blurred': {
			return -1;
		}
		case 'moving':
		case 'focused': {
			return state.slots.indexOf(state.focus.slot);
		}
	}
}

export function brnInputOtpAnswered<Slot, Cause>(
	state: Live<Slot>,
	answer: Extract<BrnInputOtpEvent<Slot, Cause>, { readonly type: 'proposal-settled' }>,
): BrnInputOtpStep<Slot, Cause> {
	if (answer.taken) {
		const { value, focus, complete } = answer;
		return {
			state: { ...state, pending: { kind: 'awaiting', value, focus, complete } },
			commands: [],
			result: BRN_INPUT_OTP_ACCEPTED,
		};
	}
	const slot = brnInputOtpFocusedSlot(state);
	if (slot === null) return brnInputOtpStay(state);
	return { state, commands: [{ type: 'restore-slot', slot }], result: BRN_INPUT_OTP_ACCEPTED };
}

export function brnInputOtpSettled<Slot, Cause>(
	state: Live<Slot>,
	context: BrnInputOtpContext,
): BrnInputOtpStep<Slot, Cause> {
	const pending = state.pending;
	const shrunk = focusOf(state) > context.value.length && state.refocus.kind === 'none';
	const next: Live<Slot> = {
		...state,
		pending: { kind: 'none' },
		refocus: shrunk ? { kind: 'awaiting-render' } : state.refocus,
	};
	const matched = pending.kind === 'awaiting' && pending.value === context.value;
	const focus = matched && pending.focus !== null ? brnInputOtpFocusAt<Slot, Cause>(next, pending.focus) : [];
	const awaited: readonly Command<Slot, Cause>[] = shrunk ? [{ type: 'await-render' }] : [];
	const complete =
		matched && pending.complete !== 'none'
			? brnInputOtpCompleted<Slot, Cause>(context.value, pending.complete, context)
			: [];
	const commands = [...focus, ...awaited, ...complete];
	if (commands.length === 0 && pending.kind === 'none') return brnInputOtpStay(state);
	return { state: next, commands, result: BRN_INPUT_OTP_ACCEPTED };
}

export function brnInputOtpRenderPassed<Slot, Cause>(
	state: Live<Slot>,
	context: BrnInputOtpContext,
): BrnInputOtpStep<Slot, Cause> {
	if (state.refocus.kind === 'none') return brnInputOtpStay(state);
	const next: Live<Slot> = { ...state, refocus: { kind: 'none' } };
	const index = context.value.length;
	const focus = focusOf(next) > index ? brnInputOtpFocusAt<Slot, Cause>(next, index) : [];
	return { state: next, commands: focus, result: BRN_INPUT_OTP_ACCEPTED };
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
			const lost = brnInputOtpFocusedSlot(state) === event.slot;
			const composing = state.composition.kind === 'composing' && state.composition.slot === event.slot;
			const reported: readonly Command<Slot, Cause>[] = lost ? [{ type: 'report-focus-lost' }] : [];
			return {
				state: {
					...state,
					slots,
					focus: lost ? { kind: 'blurred' } : state.focus,
					composition: composing ? { kind: 'none' } : state.composition,
				},
				commands: reported,
				result: BRN_INPUT_OTP_ACCEPTED,
			};
		}
	}
}

type HiddenEvent<Slot, Cause> = Extract<
	BrnInputOtpEvent<Slot, Cause>,
	{ readonly type: 'hidden-input-added' | 'hidden-input-removed' }
>;

export function brnInputOtpHiddenChanged<Slot, Cause>(
	state: Live<Slot>,
	event: HiddenEvent<Slot, Cause>,
): BrnInputOtpStep<Slot, Cause> {
	const current = state.hidden.kind === 'present' && state.hidden.input === event.input;
	switch (event.type) {
		case 'hidden-input-added': {
			if (current) return brnInputOtpStay(state);
			return {
				state: { ...state, hidden: { kind: 'present', input: event.input } },
				commands: [],
				result: BRN_INPUT_OTP_ACCEPTED,
			};
		}
		case 'hidden-input-removed': {
			if (!current) return brnInputOtpStay(state);
			return { state: { ...state, hidden: { kind: 'absent' } }, commands: [], result: BRN_INPUT_OTP_ACCEPTED };
		}
	}
}
