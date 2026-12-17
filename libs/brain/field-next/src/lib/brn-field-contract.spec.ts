import { ChangeDetectionStrategy, Component, inject, isSignal } from '@angular/core';
import { render } from '@testing-library/angular';
import * as entry from '../index';
import { BRN_FIELD, BRN_FORM, BrnField, BrnFieldBinding, BrnFieldControl, BrnFieldImports, BrnForm } from '../index';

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
	public readonly form = inject(BRN_FORM);
}

@Component({
	imports: [BrnFieldImports, Probe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm>
			<div brnField name="email">
				<input brnFieldControl />
				<brn-field-contract-probe />
			</div>
		</form>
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
		expect(Object.keys(entry).filter((name) => /REPORTS|PORT|REGISTRY|CELL/.test(name))).toEqual([]);
		expect(typeof reachable[0].validateNow).toBe('function');
	});
});

const FORM_INTERNALS = ['state', 'fieldRegistered', 'fieldRenamed', 'fieldUnregistered'] as const;

function reachesPort(value: unknown, seen: Set<unknown>, depth: number): boolean {
	if (typeof value !== 'object' || value === null || seen.has(value) || depth > 4) return false;
	seen.add(value);
	if ('resetObserved' in value || 'requestValidation' in value) return true;
	const prototype: unknown = Object.getPrototypeOf(value);
	if (prototype !== Object.prototype && prototype !== Array.prototype) return false;
	return Object.values(value).some((member) => reachesPort(member, seen, depth + 1));
}

describe('the public surface of a form', () => {
	it('offers code outside the library neither its program state nor a way to reach the fields it holds', async () => {
		const { fixture } = await render(ContractHost);
		const form = fixture.debugElement.query((node) => node.providerTokens.includes(BrnForm)).injector.get(BrnForm);
		const probe = fixture.debugElement.query((node) => node.providerTokens.includes(Probe)).componentInstance;
		for (const surface of [form, probe.form]) {
			for (const member of FORM_INTERNALS) expect(member in surface).toBe(false);
			const values = Object.getOwnPropertyNames(surface)
				.filter((name) => !name.startsWith('_'))
				.map((name) => {
					const member: unknown = Reflect.get(surface, name);
					return isSignal(member) ? member() : member;
				});
			expect(values.some((value) => reachesPort(value, new Set(), 0))).toBe(false);
		}
	});
});
