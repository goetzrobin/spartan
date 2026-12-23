import type { BrnFormControlOutcome } from '@spartan-ng/brain/form-control-next';
import type { BrnAutocompleteEvent } from './brn-autocomplete-model';

export type BrnAutocompleteAnswer = Extract<
	BrnAutocompleteEvent<never, never, never>,
	{ readonly type: 'value-taken' | 'value-refused' }
>;

export function brnAutocompleteAnswer(outcome: BrnFormControlOutcome, value: string): BrnAutocompleteAnswer {
	switch (outcome) {
		case 'emitted':
		case 'repeated':
		case 'equal': {
			return { type: 'value-taken', value };
		}
		case 'refused':
		case 'failed':
		case 'destroyed': {
			return { type: 'value-refused' };
		}
	}
}
