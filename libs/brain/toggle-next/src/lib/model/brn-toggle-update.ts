import type {
	BrnToggleCommand,
	BrnToggleEvent,
	BrnToggleState,
	BrnToggleStep,
	BrnToggleValues,
} from './brn-toggle-model';
import { brnToggleDisabled, brnToggleWrittenPressed } from './brn-toggle-views';

type State<Change, Touched> = BrnToggleState<Change, Touched>;
type Event<Change, Touched> = BrnToggleEvent<Change, Touched>;
type Step<Change, Touched> = BrnToggleStep<Change, Touched>;

function unchanged<Change, Touched>(state: State<Change, Touched>): Step<Change, Touched> {
	return { state, commands: [] };
}

function withValues<Change, Touched>(
	state: State<Change, Touched>,
	values: Partial<BrnToggleValues<Change, Touched>>,
): Step<Change, Touched> {
	return { state: { ...state, ...values }, commands: [] };
}

function valuesOf<Change, Touched>(state: State<Change, Touched>): BrnToggleValues<Change, Touched> {
	return {
		pressed: state.pressed,
		control: state.control,
		disabled: state.disabled,
		asks: state.asks,
		form: state.form,
	};
}

function pressedInputChanged<Change, Touched>(
	state: State<Change, Touched>,
	value: boolean | undefined,
): Step<Change, Touched> {
	if (value === undefined) return withValues(state, { control: 'uncontrolled' });
	return withValues(state, { control: 'controlled', pressed: value });
}

function defaultPressedInputChanged<Change, Touched>(
	state: State<Change, Touched>,
	value: boolean,
): Step<Change, Touched> {
	switch (state.kind) {
		case 'unbound': {
			if (state.control === 'controlled' || state.seed === 'form') return unchanged(state);
			return withValues(state, { pressed: value });
		}
		case 'resting':
		case 'asking': {
			return unchanged(state);
		}
	}
}

function formValueWritten<Change, Touched>(state: State<Change, Touched>, value: unknown): Step<Change, Touched> {
	const pressed = state.control === 'controlled' ? state.pressed : brnToggleWrittenPressed(value);
	switch (state.kind) {
		case 'unbound': {
			return { state: { ...state, pressed, seed: 'form' }, commands: [] };
		}
		case 'resting': {
			return withValues(state, { pressed });
		}
		case 'asking': {
			return { state: { ...valuesOf(state), kind: 'resting', pressed }, commands: [] };
		}
	}
}

function toggleRequested<Change, Touched>(state: State<Change, Touched>): Step<Change, Touched> {
	switch (state.kind) {
		case 'unbound':
		case 'asking': {
			return unchanged(state);
		}
		case 'resting': {
			if (brnToggleDisabled(state)) return unchanged(state);
			const ask = state.asks + 1;
			const next = !state.pressed;
			return {
				state: { ...valuesOf(state), kind: 'asking', asks: ask, next },
				commands: [{ type: 'ask-change', ask, pressed: next }],
			};
		}
	}
}

function changeCancelled<Change, Touched>(state: State<Change, Touched>, ask: number): Step<Change, Touched> {
	switch (state.kind) {
		case 'unbound':
		case 'resting': {
			return unchanged(state);
		}
		case 'asking': {
			if (state.asks !== ask) return unchanged(state);
			return { state: { ...valuesOf(state), kind: 'resting' }, commands: [] };
		}
	}
}

function changeAnswered<Change, Touched>(state: State<Change, Touched>, ask: number): Step<Change, Touched> {
	switch (state.kind) {
		case 'unbound':
		case 'resting': {
			return unchanged(state);
		}
		case 'asking': {
			if (state.asks !== ask) return unchanged(state);
			if (brnToggleDisabled(state)) return { state: { ...valuesOf(state), kind: 'resting' }, commands: [] };
			const pressed = state.control === 'controlled' ? state.pressed : state.next;
			const emitted: BrnToggleCommand<Change, Touched> = { type: 'emit-pressed-change', pressed: state.next };
			const listener = state.form.change;
			return {
				state: { ...valuesOf(state), kind: 'resting', pressed },
				commands:
					listener === null ? [emitted] : [emitted, { type: 'report-form-change', to: listener, pressed: state.next }],
			};
		}
	}
}

function blurred<Change, Touched>(state: State<Change, Touched>): Step<Change, Touched> {
	const listener = state.form.touched;
	if (listener === null) return unchanged(state);
	return { state, commands: [{ type: 'report-form-touched', to: listener }] };
}

function inputsBound<Change, Touched>(state: State<Change, Touched>): Step<Change, Touched> {
	switch (state.kind) {
		case 'unbound': {
			return { state: { ...valuesOf(state), kind: 'resting' }, commands: [] };
		}
		case 'resting':
		case 'asking': {
			return unchanged(state);
		}
	}
}

export function nextBrnToggleState<Change, Touched>(
	state: State<Change, Touched>,
	event: Event<Change, Touched>,
): Step<Change, Touched> {
	switch (event.type) {
		case 'inputs-bound': {
			return inputsBound(state);
		}
		case 'pressed-input-changed': {
			return pressedInputChanged(state, event.value);
		}
		case 'default-pressed-input-changed': {
			return defaultPressedInputChanged(state, event.value);
		}
		case 'disabled-input-changed': {
			return withValues(state, { disabled: event.value });
		}
		case 'activated':
		case 'program-toggle': {
			return toggleRequested(state);
		}
		case 'change-cancelled': {
			return changeCancelled(state, event.ask);
		}
		case 'change-answered': {
			return changeAnswered(state, event.ask);
		}
		case 'form-value-written': {
			return formValueWritten(state, event.value);
		}
		case 'form-disabled-changed': {
			return withValues(state, { form: { ...state.form, disabled: event.disabled } });
		}
		case 'form-change-registered': {
			return withValues(state, { form: { ...state.form, change: event.listener } });
		}
		case 'form-touched-registered': {
			return withValues(state, { form: { ...state.form, touched: event.listener } });
		}
		case 'blurred': {
			return blurred(state);
		}
	}
}
