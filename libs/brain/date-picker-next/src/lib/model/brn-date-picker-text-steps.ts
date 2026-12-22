import { brnDatePickerLocked, brnDatePickerTyped } from './brn-date-picker-text-derived';
import type {
	BrnDatePickerParsed,
	BrnDatePickerTextCommand,
	BrnDatePickerTextContext,
	BrnDatePickerTextEvent,
	BrnDatePickerTextState,
	BrnDatePickerTextStep,
} from './brn-date-picker-text-model';

type LeftState = Extract<BrnDatePickerTextState, { kind: 'proposing' | 'awaiting-owner' | 'rejected' }>;

function ignored<Value, Cause>(state: BrnDatePickerTextState): BrnDatePickerTextStep<Value, Cause> {
	return { state, commands: [], result: 'ignored' };
}

function accepted<Value, Cause>(
	state: BrnDatePickerTextState,
	commands: readonly BrnDatePickerTextCommand<Value, Cause>[] = [],
): BrnDatePickerTextStep<Value, Cause> {
	return { state, commands, result: 'accepted' };
}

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

function resting(focused: boolean): BrnDatePickerTextState {
	return focused ? { kind: 'focused' } : { kind: 'showing' };
}

function answered<Value>(state: LeftState, value: Value | null): BrnDatePickerTextState {
	return value === null && state.text !== ''
		? { kind: 'rejected', text: state.text, focused: state.focused }
		: resting(state.focused);
}

function focusedInput<Value, Cause>(
	state: BrnDatePickerTextState,
	locked: boolean,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing': {
			return accepted({ kind: 'focused' });
		}
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			if (!locked) return accepted({ kind: 'editing', text: state.text });
			return state.focused ? ignored(state) : accepted({ ...state, focused: true });
		}
		case 'focused':
		case 'editing': {
			return ignored(state);
		}
	}
}

function entered<Value, Cause>(
	state: BrnDatePickerTextState,
	context: BrnDatePickerTextContext<Value>,
	cause: Cause,
): BrnDatePickerTextStep<Value, Cause> {
	const handled: readonly BrnDatePickerTextCommand<Value, Cause>[] = [
		{ type: 'prevent-default', cause },
		{ type: 'close-popover', cause },
	];
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			return accepted(state, handled);
		}
		case 'editing': {
			return accepted(state, [...committed(brnDatePickerTyped(state.text, context), context, cause), ...handled]);
		}
	}
}

function left<Value, Cause>(state: BrnDatePickerTextState): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing': {
			return ignored(state);
		}
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			return state.focused ? accepted({ ...state, focused: false }) : ignored(state);
		}
		case 'focused':
		case 'editing': {
			return accepted({ kind: 'showing' });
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
			const commands = committed(brnDatePickerTyped(text, context), context, cause);
			return accepted(commands.length === 0 ? unproposed(text) : { kind: 'proposing', text, focused: false }, commands);
		}
	}
}

function replaced(state: BrnDatePickerTextState): BrnDatePickerTextState {
	switch (state.kind) {
		case 'showing':
		case 'focused': {
			return state;
		}
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			return resting(state.focused);
		}
		case 'editing': {
			return { kind: 'focused' };
		}
	}
}

function settled<Value, Cause>(
	state: BrnDatePickerTextState,
	value: Value | null,
	taken: boolean,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'editing':
		case 'awaiting-owner':
		case 'rejected': {
			return ignored(state);
		}
		case 'proposing': {
			return taken
				? accepted({ ...state, kind: 'awaiting-owner' }, [{ type: 'await-owner' }])
				: accepted(answered(state, value));
		}
	}
}

function renderPassed<Value, Cause>(
	state: BrnDatePickerTextState,
	value: Value | null,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'editing':
		case 'proposing':
		case 'rejected': {
			return ignored(state);
		}
		case 'awaiting-owner': {
			return accepted(answered(state, value));
		}
	}
}

function valueEmptied<Value, Cause>(state: BrnDatePickerTextState): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'editing':
		case 'rejected': {
			return ignored(state);
		}
		case 'proposing':
		case 'awaiting-owner': {
			return accepted(answered(state, null));
		}
	}
}

function valueChanged<Value, Cause>(
	state: BrnDatePickerTextState,
	value: Value | null,
): BrnDatePickerTextStep<Value, Cause> {
	if (value === null) return valueEmptied(state);
	const next = replaced(state);
	return next === state ? ignored(state) : accepted(next);
}

export function nextBrnDatePickerText<Value, Cause>(
	state: BrnDatePickerTextState,
	event: BrnDatePickerTextEvent<Value, Cause>,
	context: BrnDatePickerTextContext<Value>,
): BrnDatePickerTextStep<Value, Cause> {
	const locked = brnDatePickerLocked(context);
	switch (event.type) {
		case 'input-focused': {
			return focusedInput(state, locked);
		}
		case 'input-edited': {
			return locked ? ignored(state) : accepted({ kind: 'editing', text: event.text });
		}
		case 'input-pressed': {
			return locked || !context.openOnClick
				? ignored(state)
				: accepted(state, [{ type: 'open-popover', reason: 'input-press', cause: event.cause }]);
		}
		case 'arrow-down-pressed': {
			return locked
				? ignored(state)
				: accepted(state, [
						{ type: 'prevent-default', cause: event.cause },
						{ type: 'open-popover', reason: 'list-navigation', cause: event.cause },
					]);
		}
		case 'enter-pressed': {
			return locked ? ignored(state) : entered(state, context, event.cause);
		}
		case 'input-blurred': {
			return locked ? left(state) : blurred(state, context, event.cause);
		}
		case 'value-changed': {
			return valueChanged(state, context.value);
		}
		case 'proposal-settled': {
			return settled(state, context.value, event.taken);
		}
		case 'render-passed': {
			return renderPassed(state, context.value);
		}
		case 'clear-pressed': {
			if (locked) return ignored(state);
			return accepted<Value, Cause>(replaced(state), [
				...(context.value === null
					? []
					: [{ type: 'propose-value', value: null, reason: 'clear-press', cause: event.cause } as const]),
				{ type: 'focus-input' },
			]);
		}
		case 'date-picked': {
			const { value, cause, settle } = event;
			if (locked) return { state, commands: [{ type: 'refuse-pick', settle }], result: 'ignored' };
			return accepted(state, [{ type: 'propose-pick', value, cause, settle }]);
		}
		case 'pick-settled': {
			if (!event.taken) return ignored(state);
			return accepted(replaced(state), context.closeOnSelect ? [{ type: 'close-after-pick', cause: event.cause }] : []);
		}
	}
}
