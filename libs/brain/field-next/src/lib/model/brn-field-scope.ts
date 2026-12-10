import type { BrnFieldContext, BrnFieldState } from './brn-field-model';
import { brnFieldControlOf } from './brn-field-reads';
import { brnFieldEntryOf } from './brn-field-registrations';
import { BRN_FIELD_NO_FACTS, type BrnFieldFacts, brnFieldDisabledOf, brnFieldFacts } from './brn-field-views';

type State = BrnFieldState<unknown>;

export type BrnFieldScope =
	| { readonly kind: 'field' }
	| { readonly kind: 'item'; readonly itemDisabled: boolean }
	| { readonly kind: 'registered-control'; readonly itemDisabled: boolean }
	| { readonly kind: 'control'; readonly itemDisabled: boolean; readonly source: string };

export const BRN_FIELD_SCOPE: BrnFieldScope = { kind: 'field' };

function fieldDisabled(state: State, context: BrnFieldContext): boolean {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return brnFieldDisabledOf(state, context);
		}
		case 'destroyed': {
			return false;
		}
	}
}

function registeredDisabled(state: State, source: string | null): boolean {
	if (source !== null) return brnFieldEntryOf(state, source)?.disabled ?? false;
	const control = brnFieldControlOf(state);
	switch (control.kind) {
		case 'none': {
			return false;
		}
		case 'registered': {
			return control.disabled;
		}
	}
}

function scopeDisabled(state: State, scope: BrnFieldScope): boolean {
	switch (scope.kind) {
		case 'field': {
			return false;
		}
		case 'item': {
			return scope.itemDisabled;
		}
		case 'registered-control': {
			return scope.itemDisabled || registeredDisabled(state, null);
		}
		case 'control': {
			return scope.itemDisabled || registeredDisabled(state, scope.source);
		}
	}
}

export function brnFieldDisabledFor(state: State, context: BrnFieldContext, scope: BrnFieldScope): boolean {
	return fieldDisabled(state, context) || scopeDisabled(state, scope);
}

export function brnFieldFactsFor(state: State, context: BrnFieldContext, scope: BrnFieldScope): BrnFieldFacts {
	const facts = brnFieldFacts(state, context);
	const disabled = brnFieldDisabledFor(state, context, scope);
	return { ...facts, disabled };
}

export function brnFieldDetachedFacts(scope: BrnFieldScope): BrnFieldFacts {
	return { ...BRN_FIELD_NO_FACTS, disabled: scopeDisabled({ kind: 'destroyed' }, scope) };
}
