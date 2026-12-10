import { InjectionToken } from '@angular/core';
import type { BrnProgram } from '@spartan-ng/brain/core';
import type { BrnFieldBinders, BrnFieldFormsBinder } from './brn-field-binders';
import type { BrnFieldProgramEvent, BrnFieldProgramState, BrnFieldRef } from './brn-field-token';
import type { BrnFieldFormsFacts, BrnFieldResult, BrnFieldTrigger } from './model/brn-field-model';

export interface BrnFieldReports {
	controlValueObserved(source: string, value: unknown, filled: boolean): void;
	controlValueDismissed(source: string, value: unknown): void;
	controlCommitted(source: string, value: unknown, deferred: boolean): void;
	formsObserved(source: string, facts: BrnFieldFormsFacts): void;
	formsReleased(source: string): void;
	formSubmitObserved(source: string): void;
	formSubmitted(value: unknown): void;
	validationRequested(value: unknown): void;
	formReset(value: unknown, filled: boolean): void;
	formsReset(source: string): void;
	formErrorsChanged(errors: readonly string[]): void;
	formTriggerChanged(trigger: BrnFieldTrigger | null): void;
	formsBinderJoined(binder: BrnFieldFormsBinder): void;
	formsBinderLeft(binder: BrnFieldFormsBinder): void;
}

export interface BrnFieldPort {
	readonly field: BrnFieldRef;
	readonly reports: BrnFieldReports;
	readonly inField: boolean;
	formsAbove(): unknown;
}

export const BRN_FIELD_REPORTS = new InjectionToken<BrnFieldReports>('BrnFieldReports');

export const BRN_FIELD_PORT = new InjectionToken<BrnFieldPort>('BrnFieldPort');

export const BRN_FIELD_FORMS_ABOVE = new InjectionToken<() => unknown>('BrnFieldFormsAbove');

export function brnFieldReports(
	program: BrnProgram<BrnFieldProgramState, BrnFieldProgramEvent, BrnFieldResult>,
	binders: BrnFieldBinders,
): BrnFieldReports {
	return {
		formsBinderJoined: binders.join,
		formsBinderLeft: binders.leave,
		controlValueObserved: (source, value, filled) => {
			program.send({ type: 'control-value-observed', source, value, filled });
		},
		controlValueDismissed: (source, value) => {
			program.send({ type: 'control-value-dismissed', source, value });
		},
		controlCommitted: (source, value, deferred) => {
			program.send({ type: 'control-committed', source, value, deferred });
		},
		formsObserved: (source, facts) => {
			program.send({ type: 'forms-observed', source, facts });
		},
		formsReleased: (source) => {
			program.send({ type: 'forms-released', source });
		},
		formSubmitObserved: (source) => {
			program.send({ type: 'form-submit-observed', source });
		},
		formSubmitted: (value) => {
			program.send({ type: 'form-submitted', value });
		},
		validationRequested: (value) => {
			program.send({ type: 'validation-requested', value });
		},
		formReset: (value, filled) => {
			program.send({ type: 'form-reset', value, filled });
		},
		formsReset: (source) => {
			program.send({ type: 'forms-reset', source });
		},
		formErrorsChanged: (errors) => {
			program.send({ type: 'form-errors-changed', errors });
		},
		formTriggerChanged: (trigger) => {
			program.send({ type: 'form-trigger-changed', trigger });
		},
	};
}
