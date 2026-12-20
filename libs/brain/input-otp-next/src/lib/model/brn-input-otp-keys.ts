import {
	BRN_INPUT_OTP_HANDLED,
	brnInputOtpFocusAt,
	type BrnInputOtpLiveState,
	brnInputOtpProposed,
	brnInputOtpStay,
} from './brn-input-otp-entry';
import type { BrnInputOtpContext, BrnInputOtpKey, BrnInputOtpStep } from './brn-input-otp-model';
import { brnInputOtpCharAt, brnInputOtpRemove } from './brn-input-otp-value';

const PREVIOUS = 'ArrowLeft';
const NEXT = 'ArrowRight';
const UP = 'ArrowUp';
const DOWN = 'ArrowDown';
const HOME = 'Home';
const END = 'End';
const BACKSPACE = 'Backspace';
const DELETE = 'Delete';

function target(key: BrnInputOtpKey, index: number, context: BrnInputOtpContext): number | null {
	const last = Math.max(context.length - 1, 0);
	const end = Math.min(context.value.length, last);
	const boundary = (key.ctrlKey || key.metaKey) && !key.altKey;
	const rtl = context.direction === 'rtl';
	if (key.key === (rtl ? NEXT : PREVIOUS)) return boundary ? 0 : index - 1;
	if (key.key === (rtl ? PREVIOUS : NEXT)) return boundary ? end : Math.min(last, index + 1);
	if (key.key === HOME || key.key === UP) return 0;
	if (key.key === END || key.key === DOWN) return end;
	return null;
}

function handled<Slot, Cause>(
	state: BrnInputOtpLiveState<Slot>,
	commands: BrnInputOtpStep<Slot, Cause>['commands'],
): BrnInputOtpStep<Slot, Cause> {
	return { state, commands, result: BRN_INPUT_OTP_HANDLED };
}

function edited<Slot, Cause>(
	state: BrnInputOtpLiveState<Slot>,
	index: number,
	key: BrnInputOtpKey,
	cause: Cause,
	context: BrnInputOtpContext,
): BrnInputOtpStep<Slot, Cause> {
	const boundary = (key.ctrlKey || key.metaKey) && !key.altKey;
	const current = brnInputOtpCharAt(context.value, index);
	if (key.key === BACKSPACE && boundary) {
		return handled(state, brnInputOtpProposed('', 'keyboard', cause, 0, context));
	}
	if (key.key === DELETE) {
		return handled(
			state,
			brnInputOtpProposed(brnInputOtpRemove(context.value, index), 'keyboard', cause, index, context),
		);
	}
	if (key.key.length === 1 && key.fullSelection && current === key.key) {
		return handled(state, index < context.length - 1 ? brnInputOtpFocusAt(state, index + 1) : []);
	}
	if (key.key === BACKSPACE) {
		const previous = Math.max(0, index - 1);
		const removed = brnInputOtpRemove(context.value, current === '' ? previous : index);
		return handled(state, brnInputOtpProposed(removed, 'keyboard', cause, previous, context));
	}
	return brnInputOtpStay(state);
}

export function brnInputOtpKeyPressed<Slot, Cause>(
	state: BrnInputOtpLiveState<Slot>,
	slot: Slot,
	key: BrnInputOtpKey,
	cause: Cause,
	context: BrnInputOtpContext,
): BrnInputOtpStep<Slot, Cause> {
	const index = state.slots.indexOf(slot);
	if (index === -1 || context.disabled || state.composition.kind === 'composing') return brnInputOtpStay(state);
	const moved = target(key, index, context);
	if (moved !== null) return handled(state, brnInputOtpFocusAt(state, moved));
	if (context.readonly) return brnInputOtpStay(state);
	return edited(state, index, key, cause, context);
}
