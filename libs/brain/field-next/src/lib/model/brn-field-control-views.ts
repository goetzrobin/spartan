import type { BrnFieldContext, BrnFieldState } from './brn-field-model';
import { brnFieldEntryOf } from './brn-field-registrations';
import { brnFieldDisabledFor, brnFieldFactsFor } from './brn-field-scope';
import { type BrnFieldFacts, brnFieldInvalidShown } from './brn-field-views';

type State = BrnFieldState<unknown>;

export interface BrnFieldControlView {
	readonly facts: BrnFieldFacts;
	readonly invalid: boolean;
}

function forcedInvalid(state: State, source: string): boolean {
	if (state.kind !== 'destroyed' && state.forced.includes(source)) return true;
	return brnFieldEntryOf(state, source)?.invalid ?? false;
}

export function brnFieldControlView(
	state: State,
	context: BrnFieldContext,
	source: string,
	itemDisabled: boolean,
): BrnFieldControlView {
	const facts = brnFieldFactsFor(state, context, { kind: 'control', itemDisabled, source });
	if (forcedInvalid(state, source)) return { facts: { ...facts, valid: false }, invalid: true };
	return { facts, invalid: brnFieldInvalidShown(facts.valid, facts.disabled) };
}

export function brnFieldExcluded(state: State, context: BrnFieldContext): boolean {
	return brnFieldDisabledFor(state, context, { kind: 'registered-control', itemDisabled: false });
}
