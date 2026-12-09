import type { BrnFieldContext, BrnFieldState } from './brn-field-model';
import { brnFieldControlOf } from './brn-field-reads';
import { brnFieldDisabledFor, brnFieldFactsFor } from './brn-field-scope';
import { type BrnFieldFacts, brnFieldInvalidShown } from './brn-field-views';

type State = BrnFieldState<unknown>;

export interface BrnFieldControlView {
	readonly facts: BrnFieldFacts;
	readonly invalid: boolean;
}

function forcedInvalid(state: State, source: string): boolean {
	const control = brnFieldControlOf(state);
	switch (control.kind) {
		case 'none': {
			return false;
		}
		case 'registered': {
			return control.source === source && control.invalid;
		}
	}
}

export function brnFieldControlView(
	state: State,
	context: BrnFieldContext,
	source: string,
	itemDisabled: boolean,
): BrnFieldControlView {
	const facts = brnFieldFactsFor(state, context, { kind: 'control', itemDisabled, source });
	return { facts, invalid: forcedInvalid(state, source) || brnFieldInvalidShown(facts.valid, facts.disabled) };
}

export function brnFieldExcluded(state: State, context: BrnFieldContext): boolean {
	return brnFieldDisabledFor(state, context, { kind: 'registered-control', itemDisabled: false });
}
