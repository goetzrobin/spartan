import type { BrnFormControlOutcome } from './brn-form-control-model';

export function brnFormControlTaken(outcome: BrnFormControlOutcome): boolean {
	switch (outcome) {
		case 'emitted':
		case 'repeated': {
			return true;
		}
		case 'equal':
		case 'refused':
		case 'failed':
		case 'destroyed': {
			return false;
		}
	}
}
