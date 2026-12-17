import { type Signal, untracked } from '@angular/core';
import type { BrnFieldReports } from './brn-field-reports';
import type { BrnFieldProgramState } from './brn-field-token';
import type { BrnFormFieldRef } from './brn-form-cell';
import type { BrnFieldSnapshot } from './model/brn-field-model';
import { brnFieldControlOf, brnFieldHandleOf } from './model/brn-field-reads';

export interface BrnFormFieldPortSource {
	readonly state: Signal<BrnFieldProgramState>;
	readonly name: Signal<string | null>;
	readonly snapshot: Signal<BrnFieldSnapshot>;
	readonly blocked: Signal<boolean>;
	readonly excluded: Signal<boolean>;
	value(): unknown;
	formValue(): unknown;
	focusTarget(): HTMLElement | null;
}

export function brnFormFieldPort(source: BrnFormFieldPortSource, reports: BrnFieldReports): BrnFormFieldRef {
	return {
		name: source.name,
		snapshot: source.snapshot,
		blocked: source.blocked,
		excluded: source.excluded,
		focusTarget: () => source.focusTarget(),
		value: () => source.value(),
		formValue: () => source.formValue(),
		formErrorsChanged: reports.formErrorsChanged,
		formTriggerChanged: reports.formTriggerChanged,
		requestValidation: (submit) => {
			const value = source.value();
			if (submit) reports.formSubmitted(value);
			else reports.validationRequested(value);
		},
		resetObserved: () => {
			reports.formReset(
				source.value(),
				brnFieldHandleOf(brnFieldControlOf(untracked(source.state)))?.filled() ?? false,
			);
		},
	};
}
