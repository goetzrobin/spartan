import {
	brnDatePickerAccepted,
	brnDatePickerAwaited,
	brnDatePickerIgnored,
	brnDatePickerRenderPassed,
	brnDatePickerReplaced,
	brnDatePickerSettled,
	brnDatePickerValueChanged,
} from './brn-date-picker-text-answers';
import { brnDatePickerLocked, brnDatePickerTyped } from './brn-date-picker-text-derived';
import {
	BRN_DATE_PICKER_NO_REQUEST,
	type BrnDatePickerParsed,
	type BrnDatePickerRequest,
	type BrnDatePickerTextCommand,
	type BrnDatePickerTextContext,
	type BrnDatePickerTextEvent,
	type BrnDatePickerTextState,
	type BrnDatePickerTextStep,
} from './brn-date-picker-text-model';

function committed<Value, Cause>(
	parsed: BrnDatePickerParsed<Value>,
	context: BrnDatePickerTextContext<Value>,
	cause: Cause,
): readonly BrnDatePickerTextCommand<Value, Cause>[] {
	switch (parsed.kind) {
		case 'empty':
		case 'invalid': {
			return context.value === null ? [] : [{ type: 'propose-value', value: null, reason: 'input-change', cause }];
		}
		case 'parsed': {
			return [{ type: 'propose-value', value: parsed.value, reason: 'input-change', cause }];
		}
	}
}

function focusedInput<Value, Cause>(
	state: BrnDatePickerTextState,
	locked: boolean,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing': {
			return brnDatePickerAccepted({ kind: 'focused' });
		}
		case 'proposing':
		case 'awaiting-owner': {
			if (!locked) return brnDatePickerAccepted({ kind: 'editing', text: state.text, asked: true });
			return state.focused ? brnDatePickerIgnored(state) : brnDatePickerAccepted({ ...state, focused: true });
		}
		case 'rejected': {
			return state.focused ? brnDatePickerIgnored(state) : brnDatePickerAccepted({ ...state, focused: true });
		}
		case 'focused':
		case 'editing': {
			return brnDatePickerIgnored(state);
		}
	}
}

function tried<Value>(
	state: Extract<BrnDatePickerTextState, { kind: 'editing' | 'rejected' }>,
	parsed: BrnDatePickerParsed<Value>,
	proposed: boolean,
): BrnDatePickerTextState {
	const { text } = state;
	switch (parsed.kind) {
		case 'empty':
		case 'parsed': {
			return { kind: 'editing', text, asked: proposed };
		}
		case 'invalid': {
			return { kind: proposed ? 'proposing' : 'rejected', text, focused: true };
		}
	}
}

function entered<Value, Cause>(
	state: BrnDatePickerTextState,
	context: BrnDatePickerTextContext<Value>,
	cause: Cause,
	request: BrnDatePickerRequest,
): BrnDatePickerTextStep<Value, Cause> {
	const handled: BrnDatePickerTextCommand<Value, Cause> = { type: 'prevent-default', cause };
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'proposing':
		case 'awaiting-owner': {
			return brnDatePickerAccepted(state, [handled], request);
		}
		case 'editing':
		case 'rejected': {
			const parsed = brnDatePickerTyped(state.text, context);
			const commands = committed(parsed, context, cause);
			return brnDatePickerAccepted(tried(state, parsed, commands.length > 0), [...commands, handled], request);
		}
	}
}

function left<Value, Cause>(state: BrnDatePickerTextState): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing': {
			return brnDatePickerIgnored(state);
		}
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			return state.focused ? brnDatePickerAccepted({ ...state, focused: false }) : brnDatePickerIgnored(state);
		}
		case 'focused':
		case 'editing': {
			return brnDatePickerAccepted({ kind: 'showing' });
		}
	}
}

function unproposed(text: string): BrnDatePickerTextState {
	return text === '' ? { kind: 'showing' } : { kind: 'rejected', text, focused: false };
}

function blurred<Value, Cause>(
	state: BrnDatePickerTextState,
	context: BrnDatePickerTextContext<Value>,
	cause: Cause,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			return left(state);
		}
		case 'editing': {
			const { text } = state;
			if (state.asked) return brnDatePickerAwaited(text, false);
			const commands = committed(brnDatePickerTyped(text, context), context, cause);
			return brnDatePickerAccepted(
				commands.length === 0 ? unproposed(text) : { kind: 'proposing', text, focused: false },
				commands,
			);
		}
	}
}

function picked<Value, Cause>(state: BrnDatePickerTextState, closes: boolean): BrnDatePickerTextStep<Value, Cause> {
	return brnDatePickerAccepted(
		brnDatePickerReplaced(state),
		[],
		closes ? { kind: 'close-after-pick' } : BRN_DATE_PICKER_NO_REQUEST,
	);
}

export function nextBrnDatePickerText<Value, Cause>(
	state: BrnDatePickerTextState,
	event: BrnDatePickerTextEvent<Cause>,
	context: BrnDatePickerTextContext<Value>,
): BrnDatePickerTextStep<Value, Cause> {
	const locked = brnDatePickerLocked(context);
	switch (event.type) {
		case 'input-focused': {
			return focusedInput(state, locked);
		}
		case 'hidden-input-focused': {
			return brnDatePickerAccepted(state, [{ type: 'focus-control' }]);
		}
		case 'input-edited': {
			return locked
				? brnDatePickerIgnored(state)
				: brnDatePickerAccepted({ kind: 'editing', text: event.text, asked: false });
		}
		case 'input-pressed': {
			return locked || !context.openOnClick
				? brnDatePickerIgnored(state)
				: brnDatePickerAccepted(state, [], { kind: 'open', reason: 'input-press' });
		}
		case 'arrow-down-pressed': {
			return locked
				? brnDatePickerIgnored(state)
				: entered(state, context, event.cause, { kind: 'open', reason: 'list-navigation' });
		}
		case 'field-disabled': {
			return left(state);
		}
		case 'enter-pressed': {
			return locked ? brnDatePickerIgnored(state) : entered(state, context, event.cause, { kind: 'close' });
		}
		case 'input-blurred': {
			return locked ? left(state) : blurred(state, context, event.cause);
		}
		case 'value-changed': {
			return brnDatePickerValueChanged(state, context.value);
		}
		case 'proposal-settled': {
			return brnDatePickerSettled(state, context.value, event.taken);
		}
		case 'render-passed': {
			return brnDatePickerRenderPassed(state, context.value);
		}
		case 'clear-pressed': {
			if (locked) return brnDatePickerIgnored(state);
			return brnDatePickerAccepted<Value, Cause>(brnDatePickerReplaced(state), [
				...(context.value === null
					? []
					: [{ type: 'propose-value', value: null, reason: 'clear-press', cause: event.cause } as const]),
				{ type: 'focus-control' },
			]);
		}
		case 'date-picked': {
			return locked ? brnDatePickerIgnored(state) : brnDatePickerAccepted(state, [], { kind: 'propose-pick' });
		}
		case 'pick-kept': {
			return locked ? brnDatePickerIgnored(state) : picked(state, context.closeOnSelect && event.completes);
		}
		case 'pick-settled': {
			return event.taken ? picked(state, context.closeOnSelect && event.completes) : brnDatePickerIgnored(state);
		}
	}
}
