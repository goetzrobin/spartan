import { brnFieldCommitted, brnFieldInterrupted, brnFieldTimerCanceled } from './brn-field-commit';
import { brnFieldFormsDisplaced, brnFieldHolds, brnFieldOfferClaim, brnFieldReleasedToNative } from './brn-field-forms';
import type {
	BrnFieldCommand,
	BrnFieldContext,
	BrnFieldEvent,
	BrnFieldLive,
	BrnFieldResult,
	BrnFieldStacked,
	BrnFieldStep,
} from './brn-field-model';
import {
	brnFieldEarlierChanged,
	brnFieldEarlierOf,
	brnFieldEarlierWithout,
	brnFieldSourceRole,
} from './brn-field-registrations';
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
			const replaced =
				state.control.kind === 'registered' && state.control.source !== event.source ? state.control : null;
			const replaces = replaced !== null;
			const earlier = [
				...brnFieldEarlierWithout(state, event.source),
				...(replaced === null ? [] : [{ entry: replaced, seen: state.seen, filled: state.filled }]),
			];
			const base = replaces ? brnFieldInterrupted(state) : state;
			const held = brnFieldFormsDisplaced(state, event.formsBy);
			const release = held === null ? null : brnFieldReleasedToNative<Handle>(held);
			const woken =
				state.source.kind === 'native' && event.formsBy !== event.source
					? [brnFieldOfferClaim<Handle>(event.source)]
					: [];
			const initialValue =
				state.initialValue.kind === 'captured'
					? state.initialValue
					: ({ kind: 'captured', value: event.value } as const);
			return moved(
				{
					...base,
					...release?.state,
					control,
					earlier,
					forced: state.forced.filter((forced) => forced !== event.source),
					initialValue,
					seen: event.value,
					filled: event.filled,
					focused: base.focused && !event.disabled,
				},
				[...(replaces ? brnFieldTimerCanceled(state) : []), ...(release?.commands ?? []), ...woken],
			);
		}
	}
}

function unregistered<Handle>(state: Live<Handle>, source: string): Step<Handle> {
	if (state.forced.includes(source)) {
		return moved({ ...state, forced: state.forced.filter((forced) => forced !== source) });
	}
	if (brnFieldEarlierOf(state, source) !== null) {
		return moved({ ...state, earlier: brnFieldEarlierWithout(state, source) });
	}
	if (state.control.kind !== 'registered' || state.control.source !== source) return stay(state);
	const fallback = state.earlier.at(-1);
	if (fallback !== undefined) return fellBack(state, fallback, source);
	if (state.source.kind === 'forms' && !brnFieldHolds(state, source)) {
		return moved({ ...state, control: { kind: 'none' } });
	}
	const release =
		state.source.kind === 'forms'
			? brnFieldReleasedToNative<Handle>(source)
			: { state: {}, commands: [brnFieldOfferClaim<Handle>(source)] };
	return moved({ ...brnFieldInterrupted(state), ...release.state, control: { kind: 'none' } }, [
		...brnFieldTimerCanceled(state),
		...release.commands,
	]);
}

function fellBack<Handle>(state: Live<Handle>, previous: BrnFieldStacked<Handle>, leaving: string): Step<Handle> {
	const { entry } = previous;
	const held = brnFieldFormsDisplaced(state, entry.formsBy);
	const release = held === null ? null : brnFieldReleasedToNative<Handle>(held);
	const woken = state.source.kind === 'native' ? [brnFieldOfferClaim<Handle>(leaving)] : [];
	return moved(
		{
			...brnFieldInterrupted(state),
			...release?.state,
			control: entry,
			earlier: state.earlier.slice(0, -1),
			seen: previous.seen,
			filled: previous.filled,
			focused: state.focused && !entry.disabled,
		},
		[...brnFieldTimerCanceled(state), ...(release?.commands ?? []), ...woken],
	);
}

function renamed<Handle>(state: Live<Handle>, source: string, name: string | null): Step<Handle> {
	const control = state.control;
	const earlier = brnFieldEarlierOf(state, source);
	if (earlier !== null) {
		return earlier.entry.name === name ? stay(state) : moved(brnFieldEarlierChanged(state, source, { name }));
	}
	if (control.kind !== 'registered' || control.source !== source || control.name === name) return stay(state);
	return moved({ ...state, control: { ...control, name } });
}

function disabledChanged<Handle>(state: Live<Handle>, source: string, disabled: boolean): Step<Handle> {
	const control = state.control;
	const earlier = brnFieldEarlierOf(state, source);
	if (earlier !== null) {
		return earlier.entry.disabled === disabled
			? stay(state)
			: moved(brnFieldEarlierChanged(state, source, { disabled }));
	}
	if (control.kind !== 'registered' || control.source !== source || control.disabled === disabled) return stay(state);
	return moved({ ...state, control: { ...control, disabled }, focused: state.focused && !disabled });
}

function invalidChanged<Handle>(state: Live<Handle>, source: string, invalid: boolean): Step<Handle> {
	const control = state.control;
	if (control.kind === 'registered' && control.source === source) {
		return control.invalid === invalid ? stay(state) : moved({ ...state, control: { ...control, invalid } });
	}
	const earlier = brnFieldEarlierOf(state, source);
	if (earlier !== null) {
		return earlier.entry.invalid === invalid ? stay(state) : moved(brnFieldEarlierChanged(state, source, { invalid }));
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
			const role = brnFieldSourceRole(state, event.source);
			if (event.role === 'governed' || role === 'unknown') return stay(state);
			if (role === 'current') return blurred(state, event.value, context);
			const touched = state.source.kind === 'native' || state.touched;
			return touched === state.touched && !state.focused ? stay(state) : moved({ ...state, touched, focused: false });
		}
		case 'render-passed': {
			return renderPassed(state, event.value, context);
		}
	}
}
