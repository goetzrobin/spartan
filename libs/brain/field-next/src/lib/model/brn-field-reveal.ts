import type { BrnFieldFormsFacts, BrnFieldReveal, BrnFieldRevealCause } from './brn-field-model';

export const BRN_FIELD_HIDDEN: BrnFieldReveal = { kind: 'hidden' };

function rank(cause: BrnFieldRevealCause): number {
	switch (cause) {
		case 'forms-submit': {
			return 0;
		}
		case 'submit': {
			return 1;
		}
		case 'request': {
			return 2;
		}
	}
}

export function brnFieldRevealedBy(reveal: BrnFieldReveal, cause: BrnFieldRevealCause): BrnFieldReveal {
	switch (reveal.kind) {
		case 'hidden': {
			return { kind: 'revealed', by: cause };
		}
		case 'revealed': {
			return rank(cause) > rank(reveal.by) ? { kind: 'revealed', by: cause } : reveal;
		}
	}
}

function pristine(facts: BrnFieldFormsFacts): boolean {
	return !facts.touched && !facts.dirty;
}

export function brnFieldFormsWentPristine(before: BrnFieldFormsFacts, facts: BrnFieldFormsFacts): boolean {
	return pristine(facts) && !pristine(before);
}

function keptThrough(reveal: BrnFieldReveal, facts: BrnFieldFormsFacts): BrnFieldReveal {
	switch (reveal.kind) {
		case 'hidden': {
			return reveal;
		}
		case 'revealed': {
			return reveal.by === 'forms-submit' && !facts.submitted ? BRN_FIELD_HIDDEN : reveal;
		}
	}
}

export function brnFieldFormsReveal(
	reveal: BrnFieldReveal,
	facts: BrnFieldFormsFacts,
	wentPristine: boolean,
): BrnFieldReveal {
	const kept = wentPristine ? BRN_FIELD_HIDDEN : keptThrough(reveal, facts);
	return facts.submitted ? brnFieldRevealedBy(kept, 'forms-submit') : kept;
}

export function brnFieldRevealed(reveal: BrnFieldReveal): boolean {
	return reveal.kind === 'revealed';
}

export function brnFieldRevealedByRequest(reveal: BrnFieldReveal): boolean {
	return reveal.kind === 'revealed' && reveal.by === 'request';
}
