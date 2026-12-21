import { brnDatePickerTyped } from './brn-date-picker-text-derived';
import type {
	BrnDatePickerParsed,
	BrnDatePickerTextCommand,
	BrnDatePickerTextContext,
	BrnDatePickerTextEvent,
	BrnDatePickerTextState,
	BrnDatePickerTextStep,
} from './brn-date-picker-text-model';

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
			return context.value === null ? [] : [{ type: 'propose-value', value: null, reason: 'input-commit', cause }];
		}
		case 'parsed': {
			return [{ type: 'propose-value', value: parsed.value, reason: 'input-commit', cause }];
		}
	}
}

function focusedInput<Value, Cause>(
	state: BrnDatePickerTextState,
	locked: boolean,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing': {
			return accepted({ kind: 'focused' });
		}
		case 'rejected': {
			return locked ? ignored(state) : accepted({ kind: 'editing', text: state.text });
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
		case 'rejected': {
			return accepted(state, handled);
		}
		case 'editing': {
			const typed = brnDatePickerTyped(state.text, context);
			return accepted(typed.kind === 'invalid' ? state : { kind: 'focused' }, [
				...committed(typed, context, cause),
				...handled,
			]);
		}
	}
}

function left<Value, Cause>(state: BrnDatePickerTextState): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'rejected': {
			return ignored(state);
		}
		case 'focused':
		case 'editing': {
			return accepted({ kind: 'showing' });
		}
	}
}

function blurred<Value, Cause>(
	state: BrnDatePickerTextState,
	context: BrnDatePickerTextContext<Value>,
	cause: Cause,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'rejected': {
			return left(state);
		}
		case 'editing': {
			const typed = brnDatePickerTyped(state.text, context);
			return accepted(
				typed.kind === 'invalid' ? { kind: 'rejected', text: state.text } : { kind: 'showing' },
				committed(typed, context, cause),
			);
		}
	}
}

function replaced(state: BrnDatePickerTextState): BrnDatePickerTextState {
	switch (state.kind) {
		case 'showing':
		case 'focused': {
			return state;
		}
		case 'rejected': {
			return { kind: 'showing' };
		}
		case 'editing': {
			return { kind: 'focused' };
		}
	}
}

function valueChanged<Value, Cause>(
	state: BrnDatePickerTextState,
	value: Value | null,
): BrnDatePickerTextStep<Value, Cause> {
	const next = value === null ? state : replaced(state);
	return next === state ? ignored(state) : accepted(next);
}

function refused<Value, Cause>(state: BrnDatePickerTextState): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'editing': {
			return ignored(state);
		}
		case 'rejected': {
			return accepted({ kind: 'showing' });
		}
	}
}

export function nextBrnDatePickerText<Value, Cause>(
	state: BrnDatePickerTextState,
	event: BrnDatePickerTextEvent<Value, Cause>,
	context: BrnDatePickerTextContext<Value>,
): BrnDatePickerTextStep<Value, Cause> {
	const locked = context.disabled || context.readOnly;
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
				: accepted(state, [{ type: 'open-popover', cause: event.cause }]);
		}
		case 'arrow-down-pressed': {
			return locked
				? ignored(state)
				: accepted(state, [
						{ type: 'prevent-default', cause: event.cause },
						{ type: 'open-popover', cause: event.cause },
					]);
		}
		case 'enter-pressed': {
			return locked ? ignored(state) : entered(state, context, event.cause);
		}
		case 'input-blurred': {
			return locked ? left(state) : blurred(state, context, event.cause);
		}
		case 'value-changed': {
			return valueChanged(state, event.value);
		}
		case 'value-refused': {
			return refused(state);
		}
		case 'clear-pressed': {
			return locked
				? ignored(state)
				: accepted<Value, Cause>(replaced(state), [
						{ type: 'propose-value', value: null, reason: 'clear-press', cause: event.cause },
					]);
		}
		case 'date-picked': {
			if (locked) return ignored(state);
			const propose = { type: 'propose-value', value: event.value, reason: 'date-pick', cause: event.cause } as const;
			return accepted(
				replaced(state),
				context.closeOnSelect ? [propose, { type: 'close-popover', cause: event.cause }] : [propose],
			);
		}
	}
}
