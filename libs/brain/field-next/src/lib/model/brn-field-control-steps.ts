import { brnFieldCommitted, brnFieldInterrupted, brnFieldTimerCanceled } from './brn-field-commit';
import { brnFieldFormsDisplaced, brnFieldHolds, brnFieldOfferClaim } from './brn-field-forms';
import type {
	BrnFieldCommand,
	BrnFieldContext,
	BrnFieldEvent,
	BrnFieldLive,
	BrnFieldResult,
	BrnFieldStep,
} from './brn-field-model';
import { BRN_FIELD_NATIVE_AGAIN } from './brn-field-reveal';
import { brnFieldValuesEqual } from './brn-field-validity';
import { brnFieldValidatesOnBlur } from './brn-field-views';

type Live<Handle> = BrnFieldLive<Handle>;
type Step<Handle> = BrnFieldStep<Handle>;
type Event<Handle> = BrnFieldEvent<Handle>;
type ControlEvent<Handle> = Extract<
	Event<Handle>,
	{
		readonly type:
			| 'control-registered'
			| 'control-unregistered'
			| 'control-renamed'
			| 'control-disabled-changed'
			| 'control-invalid-changed'
			| 'control-focused'
			| 'control-disabled-while-focused'
			| 'control-blurred'
			| 'render-passed';
	}
>;

const ACCEPTED: BrnFieldResult = { decision: 'accepted' };
const IGNORED: BrnFieldResult = { decision: 'ignored' };
const AWAIT_RENDER = { type: 'await-render' } as const;

function stay<Handle>(state: Live<Handle>): Step<Handle> {
	return { state, commands: [], result: IGNORED };
}

function moved<Handle>(state: Live<Handle>, commands: readonly BrnFieldCommand<Handle>[] = []): Step<Handle> {
	return { state, commands, result: ACCEPTED };
}

function registered<Handle>(
	state: Live<Handle>,
	event: Extract<Event<Handle>, { readonly type: 'control-registered' }>,
): Step<Handle> {
	switch (event.role) {
		case 'governed': {
			return stay(state);
		}
		case 'own': {
			const control = {
				kind: 'registered' as const,
				source: event.source,
				formsBy: event.formsBy,
				name: event.name,
				handle: event.handle,
				disabled: event.disabled,
				invalid: event.invalid || state.forced.includes(event.source),
			};
			const replaces = state.control.kind === 'registered' && state.control.source !== event.source;
			const base = replaces ? brnFieldInterrupted(state) : state;
			const held = brnFieldFormsDisplaced(state, event.formsBy);
			const released = held === null ? {} : BRN_FIELD_NATIVE_AGAIN;
			const unbound: readonly BrnFieldCommand<Handle>[] =
				held === null ? [] : [{ type: 'bind-forms-events', source: held, bound: null }];
			const initialValue =
				state.initialValue.kind === 'captured'
					? state.initialValue
					: ({ kind: 'captured', value: event.value } as const);
			return moved(
				{
					...base,
					...released,
					control,
					forced: state.forced.filter((forced) => forced !== event.source),
					initialValue,
					seen: event.value,
					filled: event.filled,
					focused: base.focused && !event.disabled,
				},
				[...(replaces ? brnFieldTimerCanceled(state) : []), ...unbound],
			);
		}
	}
}

function unregistered<Handle>(state: Live<Handle>, source: string): Step<Handle> {
	if (state.forced.includes(source)) {
		return moved({ ...state, forced: state.forced.filter((forced) => forced !== source) });
	}
	if (state.control.kind !== 'registered' || state.control.source !== source) return stay(state);
	if (state.source.kind === 'forms' && !brnFieldHolds(state, source)) {
		return moved({ ...state, control: { kind: 'none' } });
	}
	const released = state.source.kind === 'forms' ? BRN_FIELD_NATIVE_AGAIN : {};
	const unbound: readonly BrnFieldCommand<Handle>[] =
		state.source.kind === 'forms' ? [{ type: 'bind-forms-events', source, bound: null }] : [];
	return moved({ ...brnFieldInterrupted(state), ...released, control: { kind: 'none' } }, [
		...brnFieldTimerCanceled(state),
		...unbound,
		brnFieldOfferClaim<Handle>(source),
	]);
}

function renamed<Handle>(state: Live<Handle>, source: string, name: string | null): Step<Handle> {
	const control = state.control;
	if (control.kind !== 'registered' || control.source !== source || control.name === name) return stay(state);
	return moved({ ...state, control: { ...control, name } });
}

function disabledChanged<Handle>(state: Live<Handle>, source: string, disabled: boolean): Step<Handle> {
	const control = state.control;
	if (control.kind !== 'registered' || control.source !== source || control.disabled === disabled) return stay(state);
	return moved({ ...state, control: { ...control, disabled }, focused: state.focused && !disabled });
}

function invalidChanged<Handle>(state: Live<Handle>, source: string, invalid: boolean): Step<Handle> {
	const control = state.control;
	if (control.kind === 'registered' && control.source === source) {
		return control.invalid === invalid ? stay(state) : moved({ ...state, control: { ...control, invalid } });
	}
	if (state.forced.includes(source) === invalid) return stay(state);
	const others = state.forced.filter((forced) => forced !== source);
	return moved({ ...state, forced: invalid ? [...others, source] : others });
}

function blurred<Handle>(state: Live<Handle>, value: unknown, context: BrnFieldContext): Step<Handle> {
	switch (state.source.kind) {
		case 'forms': {
			return state.focused ? moved({ ...state, focused: false }) : stay(state);
		}
		case 'native': {
			const next = { ...state, focused: false, touched: true };
			if (!brnFieldValidatesOnBlur(state, context)) return moved(next);
			const committed = brnFieldCommitted({ ...next, blur: { kind: 'settling', value } }, value, false, context);
			return { ...committed, commands: [...committed.commands, AWAIT_RENDER] };
		}
	}
}

function renderPassed<Handle>(state: Live<Handle>, value: unknown, context: BrnFieldContext): Step<Handle> {
	if (state.blur.kind === 'none') return stay(state);
	const blurredValue = state.blur.value;
	const settled = { ...state, blur: { kind: 'none' as const } };
	if (state.source.kind === 'forms' || !brnFieldValidatesOnBlur(state, context)) return moved(settled);
	if (brnFieldValuesEqual(value, blurredValue)) return moved(settled);
	if (state.initialValue.kind === 'captured' && brnFieldValuesEqual(value, state.initialValue.value)) {
		return moved(settled);
	}
	return brnFieldCommitted(settled, value, false, context);
}

export function brnFieldControlStep<Handle>(
	state: Live<Handle>,
	event: ControlEvent<Handle>,
	context: BrnFieldContext,
): Step<Handle> {
	switch (event.type) {
		case 'control-registered': {
			return registered(state, event);
		}
		case 'control-unregistered': {
			return unregistered(state, event.source);
		}
		case 'control-renamed': {
			return renamed(state, event.source, event.name);
		}
		case 'control-disabled-changed': {
			return disabledChanged(state, event.source, event.disabled);
		}
		case 'control-invalid-changed': {
			return invalidChanged(state, event.source, event.invalid);
		}
		case 'control-focused': {
			if (event.role === 'governed' || state.focused) return stay(state);
			return moved({ ...state, focused: true });
		}
		case 'control-disabled-while-focused': {
			if (event.role === 'governed' || !state.focused) return stay(state);
			return moved({ ...state, focused: false });
		}
		case 'control-blurred': {
			return event.role === 'governed' ? stay(state) : blurred(state, event.value, context);
		}
		case 'render-passed': {
			return renderPassed(state, event.value, context);
		}
	}
}
