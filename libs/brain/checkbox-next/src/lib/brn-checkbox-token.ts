import { inject, InjectionToken, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnFormControlMemberInput } from '@spartan-ng/brain/form-control-next';
import type { BrnCheckboxGroupEvent } from './model/brn-checkbox-group-model';
import type { BrnCheckboxGroupParent } from './model/brn-checkbox-group-views';
import type { BrnCheckboxIndicatorState } from './model/brn-checkbox-indicator-model';
import type { BrnCheckboxAriaChecked, BrnCheckboxResult } from './model/brn-checkbox-model';
import type { BrnCheckboxMarks, BrnCheckboxRole, BrnCheckboxSubmission } from './model/brn-checkbox-views';

export interface BrnCheckboxRef {
	readonly element: HTMLElement;
	readonly checked: Signal<boolean>;
	readonly indeterminate: Signal<boolean>;
	readonly forcedIndeterminate: Signal<boolean>;
	readonly shown: Signal<boolean>;
	readonly ariaChecked: Signal<BrnCheckboxAriaChecked>;
	readonly marks: Signal<BrnCheckboxMarks>;
	readonly submission: Signal<BrnCheckboxSubmission>;
	readonly role: Signal<BrnCheckboxRole>;
	readonly parent: Signal<boolean>;
	readonly groupValue: Signal<string | null>;
	readonly inputValue: Signal<string | null>;
	readonly invalid: Signal<boolean>;
	readonly ariaLabel: Signal<string | undefined>;
	readonly labelledBy: Signal<string | null>;
	readonly describedBy: Signal<string | null>;
	readonly controls: Signal<string | null>;
	readonly buttonTabIndex: Signal<number>;
}

export const BRN_CHECKBOX = new InjectionToken<BrnCheckboxRef>('BrnCheckbox');

export function injectBrnCheckbox(part: string): BrnCheckboxRef {
	const root = inject(BRN_CHECKBOX, { optional: true });
	if (root === null) {
		throw new Error(
			`${part}: BrnCheckbox is missing. Checkbox parts must be placed within <brn-checkbox>. Fix: wrap ${part} in \`<brn-checkbox>\`.`,
		);
	}
	return root;
}

export interface BrnCheckboxIndicatorListener {
	displayChanged(): void;
}

export interface BrnCheckboxMemberRef {
	readonly role: Signal<BrnCheckboxRole>;
	readonly groupValue: Signal<string | null>;
	readonly memberDisabled: Signal<boolean>;
	readonly memberId: Signal<string>;
	memberInput(): BrnFormControlMemberInput | null;
	displayChanged(): void;
	groupDisabledChanged(disabled: boolean): void;
}

export type BrnCheckboxGroupMessage = BrnCheckboxGroupEvent<BrnCheckboxMemberRef, Event>;

export interface BrnCheckboxGroupRef {
	readonly value: Signal<readonly string[]>;
	readonly allValues: Signal<readonly string[] | undefined>;
	readonly filled: Signal<boolean>;
	readonly parent: Signal<BrnCheckboxGroupParent>;
	readonly controls: Signal<string | null>;
}

export const BRN_CHECKBOX_GROUP = new InjectionToken<BrnCheckboxGroupRef>('BrnCheckboxGroup');

export interface BrnCheckboxIndicatorPresenceRef {
	readonly state: Signal<BrnCheckboxIndicatorState>;
}

export const BRN_CHECKBOX_INDICATOR_PRESENCE = new InjectionToken<BrnCheckboxIndicatorPresenceRef>(
	'BrnCheckboxIndicatorPresence',
);

export function brnCheckboxSubmitted(outcome: BrnProgramOutcome<BrnCheckboxResult>): boolean {
	switch (outcome.kind) {
		case 'queued':
		case 'disposed': {
			return false;
		}
		case 'stepped': {
			return outcome.result.decision === 'submitted';
		}
	}
}
