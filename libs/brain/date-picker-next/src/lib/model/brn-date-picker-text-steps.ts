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
			return accepted({ kind: 'focused' });
		}
		case 'clearing':
		case 'awaiting-owner':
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
		case 'clearing':
		case 'awaiting-owner':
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
		case 'clearing':
		case 'awaiting-owner':
		case 'rejected': {
			return ignored(state);
		}
		case 'focused':
		case 'editing': {
			return accepted({ kind: 'showing' });
		}
	}
}

function unread<Value>(text: string, value: Value | null): BrnDatePickerTextState {
	return value === null ? { kind: 'rejected', text } : { kind: 'clearing', text };
}

function blurred<Value, Cause>(
	state: BrnDatePickerTextState,
	context: BrnDatePickerTextContext<Value>,
	cause: Cause,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'clearing':
		case 'awaiting-owner':
		case 'rejected': {
			return left(state);
		}
		case 'editing': {
			const typed = brnDatePickerTyped(state.text, context);
			return accepted(
				typed.kind === 'invalid' ? unread(state.text, context.value) : { kind: 'showing' },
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
		case 'clearing':
		case 'awaiting-owner':
		case 'rejected': {
			return { kind: 'showing' };
		}
		case 'editing': {
			return { kind: 'focused' };
		}
	}
}

function answered<Value>(text: string, value: Value | null): BrnDatePickerTextState {
	return value === null ? { kind: 'rejected', text } : { kind: 'showing' };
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
		case 'clearing': {
			return taken
				? accepted({ kind: 'awaiting-owner', text: state.text }, [{ type: 'await-owner' }])
				: accepted(answered(state.text, value));
		}
	}
}

function ownerRendered<Value, Cause>(
	state: BrnDatePickerTextState,
	value: Value | null,
): BrnDatePickerTextStep<Value, Cause> {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'editing':
		case 'clearing':
		case 'rejected': {
			return ignored(state);
		}
		case 'awaiting-owner': {
			return accepted(answered(state.text, value));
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
		case 'clearing':
		case 'awaiting-owner': {
			return accepted({ kind: 'rejected', text: state.text });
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
		case 'owner-rendered': {
			return ownerRendered(state, context.value);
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
