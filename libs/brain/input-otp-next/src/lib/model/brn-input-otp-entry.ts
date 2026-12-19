import type {
	BrnInputOtpChangeReason,
	BrnInputOtpCommand,
	BrnInputOtpContext,
	BrnInputOtpEntryReason,
	BrnInputOtpResult,
	BrnInputOtpState,
	BrnInputOtpStep,
} from './brn-input-otp-model';
import {
	brnInputOtpCharAt,
	brnInputOtpNormalize,
	brnInputOtpNormalizeDetailed,
	brnInputOtpRemove,
	brnInputOtpReplace,
} from './brn-input-otp-value';

export type BrnInputOtpLiveState<Slot> = Exclude<BrnInputOtpState<Slot>, { readonly kind: 'destroyed' }>;
type Command<Slot, Cause> = BrnInputOtpCommand<Slot, Cause>;

export const BRN_INPUT_OTP_IGNORED: BrnInputOtpResult = { decision: 'ignored' };
export const BRN_INPUT_OTP_ACCEPTED: BrnInputOtpResult = { decision: 'accepted' };
export const BRN_INPUT_OTP_HANDLED: BrnInputOtpResult = { decision: 'handled' };

export function brnInputOtpStay<Slot, Cause>(state: BrnInputOtpState<Slot>): BrnInputOtpStep<Slot, Cause> {
	return { state, commands: [], result: BRN_INPUT_OTP_IGNORED };
}

export function brnInputOtpFocusedSlot<Slot>(state: BrnInputOtpLiveState<Slot>): Slot | null {
	switch (state.focus.kind) {
		case 'blurred': {
			return null;
		}
		case 'moving':
		case 'focused': {
			return state.focus.slot;
		}
	}
}

export function brnInputOtpSlotAt<Slot>(state: BrnInputOtpLiveState<Slot>, index: number): Slot | null {
	const last = Math.max(state.slots.length - 1, 0);
	return state.slots[Math.min(Math.max(index, 0), last)] ?? null;
}

export function brnInputOtpFocusAt<Slot, Cause>(
	state: BrnInputOtpLiveState<Slot>,
	index: number,
): readonly Command<Slot, Cause>[] {
	const slot = brnInputOtpSlotAt(state, index);
	return slot === null ? [] : [{ type: 'focus-slot', slot }];
}

function completion(
	next: string,
	reason: BrnInputOtpChangeReason,
	context: BrnInputOtpContext,
): BrnInputOtpEntryReason | 'none' {
	switch (reason) {
		case 'input-change':
		case 'input-paste': {
			const complete = next.length === context.length;
			const fresh = context.value.length !== context.length || reason === 'input-paste';
			return complete && fresh ? reason : 'none';
		}
		case 'input-clear':
		case 'keyboard': {
			return 'none';
		}
	}
}

export function brnInputOtpCompleted<Slot, Cause>(
	value: string,
	reason: BrnInputOtpEntryReason,
	context: BrnInputOtpContext,
): readonly Command<Slot, Cause>[] {
	const submit: readonly Command<Slot, Cause>[] = context.autoSubmit ? [{ type: 'submit-form' }] : [];
	return [{ type: 'emit-complete', value, reason }, ...submit];
}

export function brnInputOtpProposed<Slot, Cause>(
	value: string,
	reason: BrnInputOtpChangeReason,
	cause: Cause,
	focus: number | null,
	context: BrnInputOtpContext,
): readonly Command<Slot, Cause>[] {
	const next = brnInputOtpNormalize(value, context.length, context.validationType, context.normalize);
	const complete = completion(next, reason, context);
	if (next !== context.value) return [{ type: 'propose-value', value: next, reason, cause, focus, complete }];
	switch (complete) {
		case 'none': {
			return [];
		}
		case 'input-change':
		case 'input-paste': {
			return brnInputOtpCompleted<Slot, Cause>(next, complete, context);
		}
	}
}

function invalid<Slot, Cause>(
	raw: string,
	rejected: boolean,
	reason: BrnInputOtpEntryReason,
	cause: Cause,
): readonly Command<Slot, Cause>[] {
	return rejected ? [{ type: 'emit-invalid', value: raw, reason, cause }] : [];
}

function emptied<Slot, Cause>(
	state: BrnInputOtpLiveState<Slot>,
	slot: Slot,
	index: number,
	raw: string,
	reason: BrnInputOtpEntryReason,
	cause: Cause,
	context: BrnInputOtpContext,
): readonly Command<Slot, Cause>[] {
	switch (reason) {
		case 'input-paste': {
			return [];
		}
		case 'input-change': {
			if (raw === '') {
				return brnInputOtpProposed(brnInputOtpRemove(context.value, index), 'input-clear', cause, null, context);
			}
			const selectable = brnInputOtpCharAt(context.value, index) !== '' && brnInputOtpFocusedSlot(state) === slot;
			return selectable ? [{ type: 'select-slot', slot }] : [];
		}
	}
}

export function brnInputOtpEntered<Slot, Cause>(
	state: BrnInputOtpLiveState<Slot>,
	slot: Slot,
	raw: string,
	reason: BrnInputOtpEntryReason,
	cause: Cause,
	context: BrnInputOtpContext,
): BrnInputOtpStep<Slot, Cause> {
	const index = state.slots.indexOf(slot);
	if (index === -1) return brnInputOtpStay(state);
	const { value, rejected } = brnInputOtpNormalizeDetailed(
		raw,
		context.length,
		context.validationType,
		context.normalize,
	);
	const reported = invalid<Slot, Cause>(raw, rejected, reason, cause);
	const changed =
		value === ''
			? emptied<Slot, Cause>(state, slot, index, raw, reason, cause, context)
			: brnInputOtpProposed<Slot, Cause>(
					brnInputOtpReplace(context.value, index, value, context.length, context.validationType, context.normalize),
					reason,
					cause,
					Math.min(index + Array.from(value).length, context.length - 1),
					context,
				);
	const restored: readonly Command<Slot, Cause>[] = reason === 'input-change' ? [{ type: 'restore-slot', slot }] : [];
	const commands = [...reported, ...changed, ...restored];
	return { state, commands, result: reason === 'input-paste' ? BRN_INPUT_OTP_HANDLED : BRN_INPUT_OTP_ACCEPTED };
}

export function brnInputOtpAutofilled<Slot, Cause>(
	state: BrnInputOtpLiveState<Slot>,
	raw: string,
	cause: Cause,
	context: BrnInputOtpContext,
): BrnInputOtpStep<Slot, Cause> {
	const { value, rejected } = brnInputOtpNormalizeDetailed(
		raw,
		context.length,
		context.validationType,
		context.normalize,
	);
	const focus = value === '' ? null : Array.from(value).length - 1;
	const restore: Command<Slot, Cause> = { type: 'restore-hidden-input' };
	return {
		state,
		commands: [
			...invalid<Slot, Cause>(raw, rejected, 'input-change', cause),
			restore,
			...brnInputOtpProposed<Slot, Cause>(value, 'input-change', cause, focus, context),
		],
		result: BRN_INPUT_OTP_ACCEPTED,
	};
}
