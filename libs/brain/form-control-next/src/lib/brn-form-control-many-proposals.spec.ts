import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import { BrnFormControl } from './brn-form-control';
import { BRN_FORM_CONTROL, type BrnFormControlRef, provideBrnFormControl } from './brn-form-control-token';

@Component({
	selector: 'brn-test-many',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-many-',
			equalProposal: signal('refused'),
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, outputs: ['valueChange'] }],
	template: '',
})
class TestMany {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

describe('BrnFormControl, many proposals from one handler', () => {
	it('takes 34 of them in order, and the next one after them', async () => {
		const many = Array.from({ length: 34 }, (_, index) => `v${index}`);
		const form = new FormControl('');
		const changes: string[] = [];
		const changed = (value: string): void => {
			changes.push(value);
			if (value !== 'first') return;
			for (const next of many) controlOf().propose(next, 'item-press', null);
		};
		const view = await render(`<brn-test-many [formControl]="form" (valueChange)="changed($event)" />`, {
			imports: [TestMany, ReactiveFormsModule],
			componentProperties: { form, changed },
		});
		const controlOf = (): BrnFormControlRef<string> =>
			(view.fixture.debugElement.query((node) => node.name === 'brn-test-many').componentInstance as TestMany).control;
		controlOf().propose('first', 'item-press', null);
		expect(changes).toEqual(['first', ...many]);
		expect(form.value).toBe('v33');
		controlOf().propose('next', 'item-press', null);
		expect(changes.at(-1)).toBe('next');
		expect(form.value).toBe('next');
	});
});
