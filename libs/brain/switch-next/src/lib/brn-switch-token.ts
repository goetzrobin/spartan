import { inject, InjectionToken, type Provider, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import {
	BRN_SWITCH_TOGGLE_ON_ENTER,
	type BrnSwitchEvent,
	type BrnSwitchResult,
	type BrnSwitchSize,
	type BrnSwitchState,
} from './model/brn-switch-model';
import type { BrnSwitchMarks, BrnSwitchSubmission } from './model/brn-switch-views';

export interface BrnSwitchConfig {
	readonly toggleOnEnter: boolean;
}

export const BRN_SWITCH_CONFIG = new InjectionToken<BrnSwitchConfig>('BrnSwitchConfig', {
	providedIn: 'root',
	factory: () => ({ toggleOnEnter: BRN_SWITCH_TOGGLE_ON_ENTER }),
});

export function provideBrnSwitchConfig(config: BrnSwitchConfig): Provider {
	return { provide: BRN_SWITCH_CONFIG, useValue: config };
}

export interface BrnSwitchRef {
	readonly state: Signal<BrnSwitchState>;
	readonly checked: Signal<boolean>;
	readonly marks: Signal<BrnSwitchMarks>;
	readonly submission: Signal<BrnSwitchSubmission>;
	readonly size: Signal<BrnSwitchSize>;
	readonly value: Signal<string | null>;
	readonly invalid: Signal<boolean>;
	readonly ariaLabel: Signal<string | null>;
	readonly labelledBy: Signal<string | null>;
	readonly describedBy: Signal<string | null>;
	readonly buttonTabIndex: Signal<number>;
	send(event: BrnSwitchEvent<Event>): BrnProgramOutcome<BrnSwitchResult>;
}

export const BRN_SWITCH = new InjectionToken<BrnSwitchRef>('BrnSwitch');

export function injectBrnSwitch(part: string): BrnSwitchRef {
	const root = inject(BRN_SWITCH, { optional: true });
	if (root === null) {
		throw new Error(`${part}: BrnSwitch is missing. Switch parts must be placed within <brn-switch>.`);
	}
	return root;
}

export function brnSwitchBlocked(outcome: BrnProgramOutcome<BrnSwitchResult>): boolean {
	switch (outcome.kind) {
		case 'queued': {
			return false;
		}
		case 'stepped': {
			return outcome.result.decision === 'blocked';
		}
	}
}
