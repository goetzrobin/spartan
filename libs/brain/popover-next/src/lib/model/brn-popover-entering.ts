import type { BrnPopoverInstant } from './brn-popover-press-instant';

export type BrnInitialEntry = 'still' | 'with-parent';

export type BrnPopoverEntering =
	| { kind: 'none' }
	| { kind: 'own' }
	| { kind: 'with-parent'; instant: BrnPopoverInstant }
	| { kind: 'running-with-parent'; instant: BrnPopoverInstant };

export const BRN_NOT_ENTERING: BrnPopoverEntering = { kind: 'none' };

export const BRN_ENTERING_OWN: BrnPopoverEntering = { kind: 'own' };

export function brnEntersInitially(entry: BrnInitialEntry): boolean {
	switch (entry) {
		case 'still': {
			return false;
		}
		case 'with-parent': {
			return true;
		}
	}
}

export function brnEnterStarted(entering: BrnPopoverEntering): BrnPopoverEntering {
	switch (entering.kind) {
		case 'own': {
			return BRN_NOT_ENTERING;
		}
		case 'with-parent': {
			return { kind: 'running-with-parent', instant: entering.instant };
		}
		case 'none':
		case 'running-with-parent': {
			return entering;
		}
	}
}

export function brnEnterFinished(entering: BrnPopoverEntering): BrnPopoverEntering {
	switch (entering.kind) {
		case 'with-parent': {
			return BRN_ENTERING_OWN;
		}
		case 'running-with-parent': {
			return BRN_NOT_ENTERING;
		}
		case 'none':
		case 'own': {
			return entering;
		}
	}
}

export function brnEnteringWithParent(
	entering: BrnPopoverEntering,
	instant: BrnPopoverInstant | null,
): BrnPopoverEntering {
	switch (entering.kind) {
		case 'own':
		case 'with-parent': {
			return instant === null ? BRN_ENTERING_OWN : { kind: 'with-parent', instant };
		}
		case 'none':
		case 'running-with-parent': {
			return entering;
		}
	}
}

export function brnEnterPending(entering: BrnPopoverEntering): boolean {
	switch (entering.kind) {
		case 'own':
		case 'with-parent': {
			return true;
		}
		case 'none':
		case 'running-with-parent': {
			return false;
		}
	}
}

export function brnInheritedInstant(entering: BrnPopoverEntering): BrnPopoverInstant | null {
	switch (entering.kind) {
		case 'with-parent':
		case 'running-with-parent': {
			return entering.instant;
		}
		case 'none':
		case 'own': {
			return null;
		}
	}
}
