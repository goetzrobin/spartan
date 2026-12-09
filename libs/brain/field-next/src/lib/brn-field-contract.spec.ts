import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { render } from '@testing-library/angular';
import * as entry from '../index';
import { BRN_FIELD, BrnField, BrnFieldBinding, BrnFieldControl, BrnFieldImports } from '../index';

const INTERNAL_REPORTS = [
	'controlInvalidChanged',
	'controlValueObserved',
	'controlValueDismissed',
	'controlCommitted',
	'formsObserved',
	'formsReleased',
	'formSubmitObserved',
	'formSubmitted',
	'validationRequested',
	'formReset',
	'formsReset',
	'formErrorsChanged',
	'formTriggerChanged',
	'requestValidation',
	'resetObserved',
] as const;

@Component({
	selector: 'brn-field-contract-probe',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '',
})
class Probe {
	public readonly field = inject(BRN_FIELD);
}

@Component({
	imports: [BrnFieldImports, Probe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnFieldControl />
			<brn-field-contract-probe />
		</div>
	`,
})
class ContractHost {}

describe('the public surface of a field', () => {
	it('offers code outside the library no way to send the events the library observes itself', async () => {
		const { fixture } = await render(ContractHost);
		const reachable = [
			fixture.debugElement.query((node) => node.providerTokens.includes(BrnField)).injector.get(BrnField),
			fixture.debugElement.query((node) => node.providerTokens.includes(Probe)).componentInstance.field,
			fixture.debugElement.query((node) => node.providerTokens.includes(BrnFieldControl)).injector.get(BrnFieldBinding)
				.field,
		];
		for (const surface of reachable) {
			for (const report of INTERNAL_REPORTS) expect(report in surface).toBe(false);
		}
		expect(Object.keys(entry).filter((name) => /REPORTS|PORT/.test(name))).toEqual([]);
		expect(typeof reachable[0].validateNow).toBe('function');
	});
});
