import {
	BRN_INPUT_OTP_ACCEPTED,
	BRN_INPUT_OTP_HANDLED,
	brnInputOtpAutofilled,
	brnInputOtpEntered,
	brnInputOtpFocusAt,
	brnInputOtpFocusedSlot,
	type BrnInputOtpLiveState,
	brnInputOtpStay,
} from './brn-input-otp-entry';
import { brnInputOtpKeyPressed } from './brn-input-otp-keys';
import type {
	BrnInputOtpClipboard,
	BrnInputOtpCommand,
	BrnInputOtpContext,
	BrnInputOtpEvent,
	BrnInputOtpState,
	BrnInputOtpStep,
} from './brn-input-otp-model';
import {
	brnInputOtpChecks,
	brnInputOtpEntryLocked,
	brnInputOtpHiddenChanged,
	brnInputOtpRenderPassed,
	brnInputOtpSettled,
	brnInputOtpSlotsChanged,
} from './brn-input-otp-rules';
import { brnInputOtpCharAt } from './brn-input-otp-value';

type Live<Slot> = BrnInputOtpLiveState<Slot>;
type Step<Slot, Cause> = BrnInputOtpStep<Slot, Cause>;

function moved<Slot, Cause>(
	next: Live<Slot>,
	commands: readonly BrnInputOtpCommand<Slot, Cause>[] = [],
): Step<Slot, Cause> {
	return { state: next, commands, result: BRN_INPUT_OTP_ACCEPTED };
}

function flagged<Slot, Cause>(state: Live<Slot>, key: 'hovered' | 'pressed', on: boolean): Step<Slot, Cause> {
	return state[key] === on ? brnInputOtpStay(state) : moved({ ...state, [key]: on });
}

function focused<Slot, Cause>(state: Live<Slot>, slot: Slot, context: BrnInputOtpContext): Step<Slot, Cause> {
	const index = state.slots.indexOf(slot);
	if (context.disabled || index === -1) return brnInputOtpStay(state);
	const next: Live<Slot> = { ...state, focus: { kind: 'focused', slot } };
	if (index > context.value.length) {
		return moved(next, brnInputOtpFocusAt(next, Math.min(context.value.length, context.length - 1)));
	}
	if (state.focus.kind === 'moving' && state.focus.slot === slot) return moved(next);
	return moved(next, [{ type: 'select-slot', slot }]);
}

function blurred<Slot, Cause>(state: Live<Slot>, inside: boolean): Step<Slot, Cause> {
	if (inside || state.focus.kind === 'blurred') return brnInputOtpStay(state);
	return moved({ ...state, focus: { kind: 'blurred' } });
}

function disabled<Slot, Cause>(state: Live<Slot>, context: BrnInputOtpContext): Step<Slot, Cause> {
	const idle = state.focus.kind === 'blurred' && !state.hovered && !state.pressed;
	if (!context.disabled || idle) return brnInputOtpStay(state);
	return moved({ ...state, focus: { kind: 'blurred' }, hovered: false, pressed: false });
}

function pasted<Slot, Cause>(
	state: Live<Slot>,
	slot: Slot,
	clipboard: BrnInputOtpClipboard,
	cause: Cause,
	context: BrnInputOtpContext,
): Step<Slot, Cause> {
	if (brnInputOtpEntryLocked(context)) return brnInputOtpStay(state);
	switch (clipboard.kind) {
		case 'unreadable': {
			const warning = {
				type: 'warn',
				warning: 'unreadable-clipboard',
				length: context.length,
				count: state.slots.length,
			} as const;
			return { state, commands: [warning], result: BRN_INPUT_OTP_ACCEPTED };
		}
		case 'text': {
			return brnInputOtpEntered(state, slot, clipboard.text, 'input-paste', cause, context);
		}
	}
}

function typed<Slot, Cause>(
	state: Live<Slot>,
	slot: Slot,
	text: string,
	cause: Cause,
	context: BrnInputOtpContext,
): Step<Slot, Cause> {
	if (brnInputOtpEntryLocked(context)) {
		return { state, commands: [{ type: 'restore-slot', slot }], result: BRN_INPUT_OTP_ACCEPTED };
	}
	switch (state.composition.kind) {
		case 'composing': {
			if (state.composition.slot === slot) {
				return moved({ ...state, composition: { kind: 'composing', slot, text } });
			}
			return brnInputOtpEntered(state, slot, text, 'input-change', cause, context);
		}
		case 'none': {
			return brnInputOtpEntered(state, slot, text, 'input-change', cause, context);
		}
	}
}

function compositionStarted<Slot, Cause>(
	state: Live<Slot>,
	slot: Slot,
	context: BrnInputOtpContext,
): Step<Slot, Cause> {
	const index = state.slots.indexOf(slot);
	if (context.android || index === -1) return brnInputOtpStay(state);
	const text = brnInputOtpCharAt(context.value, index);
	return moved({ ...state, composition: { kind: 'composing', slot, text } });
}

function compositionEnded<Slot, Cause>(
	state: Live<Slot>,
	slot: Slot,
	text: string,
	cause: Cause,
	context: BrnInputOtpContext,
): Step<Slot, Cause> {
	switch (state.composition.kind) {
		case 'none': {
			return brnInputOtpStay(state);
		}
		case 'composing': {
			const next: Live<Slot> = { ...state, composition: { kind: 'none' } };
			if (brnInputOtpEntryLocked(context)) return moved(next, [{ type: 'restore-slot', slot }]);
			const entered = brnInputOtpEntered(next, slot, text, 'input-change', cause, context);
			return moved(next, entered.commands);
		}
	}
}

function hiddenTyped<Slot, Cause>(
	state: Live<Slot>,
	text: string,
	prevented: boolean,
	cause: Cause,
	context: BrnInputOtpContext,
): Step<Slot, Cause> {
	if (prevented || brnInputOtpEntryLocked(context)) {
		return { state, commands: [{ type: 'restore-hidden-input' }], result: BRN_INPUT_OTP_ACCEPTED };
	}
	return brnInputOtpAutofilled(state, text, cause, context);
}

function pressed<Slot, Cause>(
	state: Live<Slot>,
	slot: Slot,
	prevented: boolean,
	context: BrnInputOtpContext,
): Step<Slot, Cause> {
	if (prevented || context.disabled || !state.slots.includes(slot)) return brnInputOtpStay(state);
	return { state, commands: [{ type: 'focus-slot', slot }], result: BRN_INPUT_OTP_HANDLED };
}

function rendered<Slot, Cause>(state: Live<Slot>, context: BrnInputOtpContext): Step<Slot, Cause> {
	switch (state.kind) {
		case 'rendered': {
			return brnInputOtpStay(state);
		}
		case 'idle': {
			const next: Live<Slot> = { ...state, kind: 'rendered' };
			const focus = context.autofocus ? brnInputOtpFocusAt<Slot, Cause>(next, context.value.length) : [];
			return moved(next, [...brnInputOtpChecks<Slot, Cause>(next, context), ...focus]);
		}
	}
}

function live<Slot, Cause>(
	state: Live<Slot>,
	event: BrnInputOtpEvent<Slot, Cause>,
	context: BrnInputOtpContext,
): Step<Slot, Cause> {
	switch (event.type) {
		case 'slot-added':
		case 'slot-removed': {
			return brnInputOtpSlotsChanged(state, event);
		}
		case 'slot-pressed': {
			return pressed(state, event.slot, event.prevented, context);
		}
		case 'slot-focused': {
			return focused(state, event.slot, context);
		}
		case 'slot-blurred': {
			return blurred(state, event.inside);
		}
		case 'slot-typed': {
			return typed(state, event.slot, event.text, event.cause, context);
		}
		case 'slot-pasted': {
			return pasted(state, event.slot, event.clipboard, event.cause, context);
		}
		case 'slot-key-pressed': {
			return brnInputOtpKeyPressed(state, event.slot, event.key, event.cause, context);
		}
		case 'composition-started': {
			return compositionStarted(state, event.slot, context);
		}
		case 'composition-ended': {
			return compositionEnded(state, event.slot, event.text, event.cause, context);
		}
		case 'hidden-input-added':
		case 'hidden-input-removed': {
			return brnInputOtpHiddenChanged(state, event);
		}
		case 'hidden-input-focused': {
			return { state, commands: brnInputOtpFocusAt(state, 0), result: BRN_INPUT_OTP_ACCEPTED };
		}
		case 'hidden-input-invalid': {
			return state.hiddenInput.kind === 'grown'
				? brnInputOtpStay(state)
				: moved({ ...state, hiddenInput: { kind: 'grown' } });
		}
		case 'hidden-input-typed': {
			return hiddenTyped(state, event.text, event.prevented, event.cause, context);
		}
		case 'proposal-settled': {
			if (!event.taken) {
				const slot = brnInputOtpFocusedSlot(state);
				if (slot === null) return brnInputOtpStay(state);
				return { state, commands: [{ type: 'restore-slot', slot }], result: BRN_INPUT_OTP_ACCEPTED };
			}
			const { value, focus, complete } = event;
			return moved({ ...state, pending: { kind: 'awaiting', value, focus, complete } });
		}
		case 'value-changed': {
			return brnInputOtpSettled(state, context);
		}
		case 'render-passed': {
			return brnInputOtpRenderPassed(state, context);
		}
		case 'disabled-changed': {
			return disabled(state, context);
		}
		case 'length-changed': {
			const checks = state.kind === 'rendered' ? brnInputOtpChecks<Slot, Cause>(state, context) : [];
			return checks.length === 0 ? brnInputOtpStay(state) : { state, commands: checks, result: BRN_INPUT_OTP_ACCEPTED };
		}
		case 'pointer-entered': {
			return flagged(state, 'hovered', !context.disabled);
		}
		case 'pointer-left': {
			return flagged(state, 'hovered', false);
		}
		case 'pointer-pressed': {
			if (context.disabled || state.pressed) return brnInputOtpStay(state);
			return moved({ ...state, pressed: true }, [{ type: 'watch-release' }]);
		}
		case 'pointer-released':
		case 'pointer-cancelled': {
			return flagged(state, 'pressed', false);
		}
		case 'rendered': {
			return rendered(state, context);
		}
		case 'focus-requested': {
			const index = Math.min(context.value.length, context.length - 1);
			return { state, commands: brnInputOtpFocusAt(state, index), result: BRN_INPUT_OTP_ACCEPTED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: BRN_INPUT_OTP_ACCEPTED };
		}
	}
}

function moving<Slot, Cause>(step: Step<Slot, Cause>): Step<Slot, Cause> {
	const target = step.commands.reduce<Slot | null>(
		(slot, command) => (command.type === 'focus-slot' ? command.slot : slot),
		null,
	);
	if (target === null || step.state.kind === 'destroyed') return step;
	return { ...step, state: { ...step.state, focus: { kind: 'moving', slot: target } } };
}

export function nextBrnInputOtpState<Slot, Cause>(
	state: BrnInputOtpState<Slot>,
	event: BrnInputOtpEvent<Slot, Cause>,
	context: BrnInputOtpContext,
): Step<Slot, Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return brnInputOtpStay(state);
		}
		case 'idle':
		case 'rendered': {
			return moving(live(state, event, context));
		}
	}
}
