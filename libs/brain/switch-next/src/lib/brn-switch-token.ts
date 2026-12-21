import { inject, InjectionToken, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnSwitchResult, BrnSwitchSize } from './model/brn-switch-model';
import type { BrnSwitchMarks, BrnSwitchSubmission } from './model/brn-switch-views';

export interface BrnSwitchRef {
	readonly checked: Signal<boolean>;
	readonly marks: Signal<BrnSwitchMarks>;
	readonly submission: Signal<BrnSwitchSubmission>;
	readonly size: Signal<BrnSwitchSize>;
	readonly value: Signal<string | undefined>;
	readonly invalid: Signal<boolean>;
	readonly ariaLabel: Signal<string | undefined>;
	readonly labelledBy: Signal<string | null>;
	readonly describedBy: Signal<string | null>;
	readonly buttonTabIndex: Signal<number>;
}

export const BRN_SWITCH = new InjectionToken<BrnSwitchRef>('BrnSwitch');

export function injectBrnSwitch(part: string): BrnSwitchRef {
	const root = inject(BRN_SWITCH, { optional: true });
	if (root === null) {
		throw new Error(
			`${part}: BrnSwitch is missing. Switch parts must be placed within <brn-switch>. Fix: wrap ${part} in \`<brn-switch>\`.`,
		);
	}
	return root;
}

export function brnSwitchBlocked(outcome: BrnProgramOutcome<BrnSwitchResult>): boolean {
	switch (outcome.kind) {
		case 'queued':
		case 'disposed': {
			return false;
		}
		case 'stepped': {
			return outcome.result.decision === 'blocked';
		}
	}
}
