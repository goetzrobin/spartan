import type { BrnProgram } from '@spartan-ng/brain/core';
import type { BrnFieldProgramEvent, BrnFieldProgramState, BrnFieldReports } from './brn-field-token';
import type { BrnFieldResult } from './model/brn-field-model';

export function brnFieldReports(
	program: BrnProgram<BrnFieldProgramState, BrnFieldProgramEvent, BrnFieldResult>,
): BrnFieldReports {
	return {
		controlInvalidChanged: (source, invalid) => {
			program.send({ type: 'control-invalid-changed', source, invalid });
		},
		controlValueObserved: (source, value, filled) => {
			program.send({ type: 'control-value-observed', source, value, filled });
		},
		controlValueDismissed: (value) => {
			program.send({ type: 'control-value-dismissed', value });
		},
		controlCommitted: (value, deferred) => {
			program.send({ type: 'control-committed', value, deferred });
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
	};
}
