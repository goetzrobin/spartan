import type { BrnFieldContext, BrnFieldState } from './brn-field-model';
import { brnFieldControlOf } from './brn-field-reads';
import { type BrnFieldFacts, brnFieldDisabledOf, brnFieldFacts } from './brn-field-views';

type State = BrnFieldState<unknown>;

export interface BrnFieldControlView {
	readonly facts: BrnFieldFacts;
	readonly invalid: boolean;
}

function ownFlags(state: State, source: string): { readonly disabled: boolean; readonly invalid: boolean } {
	const control = brnFieldControlOf(state);
	switch (control.kind) {
		case 'none': {
			return { disabled: false, invalid: false };
		}
		case 'registered': {
			return control.source === source
				? { disabled: control.disabled, invalid: control.invalid }
				: { disabled: false, invalid: false };
		}
	}
}

export function brnFieldControlView(
	state: State,
	context: BrnFieldContext,
	source: string,
	itemDisabled: boolean,
): BrnFieldControlView {
	const field = brnFieldFacts(state, context);
	const own = ownFlags(state, source);
	const disabled = field.disabled || itemDisabled || own.disabled;
	return {
		facts: { ...field, disabled, focused: field.focused && !disabled },
		invalid: own.invalid || (field.valid === false && !disabled),
	};
}

export function brnFieldRegisteredDisabled(state: State): boolean {
	const control = brnFieldControlOf(state);
	return control.kind === 'registered' && control.disabled;
}

export function brnFieldExcluded(state: State, context: BrnFieldContext): boolean {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return brnFieldDisabledOf(state, context) || (state.control.kind === 'registered' && state.control.disabled);
		}
		case 'destroyed': {
			return false;
		}
	}
}
