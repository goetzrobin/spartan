import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnRadioGroupImports } from '../index';

const VERSIONS = (first: string): string => `
	<button type="button">before</button>
	<div brnRadioGroup [value]="value">
		<brn-radio ${first} value="16.1.4">16.1.4</brn-radio>
		<brn-radio value="16.0.0">16.0.0</brn-radio>
		<brn-radio value="15.3.0">15.3.0</brn-radio>
	</div>
	<button type="button">after</button>
`;

describe('BrnRadioGroup, 1.x brn-radio.spec', () => {
	it('should focus the first radio when tabbing into a group reset to no selected value [old-rad-1]', async () => {
		const user = userEvent.setup();
		const { getAllByRole, getByText, rerender } = await render(VERSIONS(''), {
			imports: [...BrnRadioGroupImports],
			componentProperties: { value: '16.0.0' as string | null },
		});
		const radioButtons = getAllByRole('radio');
		getByText('before').focus();
		await user.tab();
		expect(radioButtons[1]).toHaveFocus();

		await rerender({ componentProperties: { value: null } });
		for (const radio of radioButtons) expect(radio).toHaveAttribute('aria-checked', 'false');
		getByText('before').focus();
		await user.tab();
		expect(radioButtons[1]).toHaveFocus();
		await user.tab();
		expect(getByText('after')).toHaveFocus();
	});

	it('should focus the first enabled radio when tabbing into a reset group with a disabled first radio [old-rad-2]', async () => {
		const user = userEvent.setup();
		const { getAllByRole, getByText, rerender } = await render(VERSIONS('disabled'), {
			imports: [...BrnRadioGroupImports],
			componentProperties: { value: '15.3.0' as string | null },
		});
		const radioButtons = getAllByRole('radio');
		getByText('before').focus();
		await user.tab();
		expect(radioButtons[2]).toHaveFocus();

		await rerender({ componentProperties: { value: null } });
		getByText('before').focus();
		await user.tab();
		expect(radioButtons[2]).toHaveFocus();
		await user.tab();
		expect(getByText('after')).toHaveFocus();
	});

	it('tabs into the first enabled radio of a group that never had a value [ng-rg-4]', async () => {
		const user = userEvent.setup();
		const { getAllByRole, getByText } = await render(VERSIONS('disabled'), {
			imports: [...BrnRadioGroupImports],
			componentProperties: { value: null as string | null },
		});
		getByText('before').focus();
		await user.tab();
		expect(getAllByRole('radio')[1]).toHaveFocus();
		await user.tab();
		expect(getByText('after')).toHaveFocus();
	});

	it('should disable the radio button when disabled is true (reactive forms) [old-rad-3]', async () => {
		const form = new FormGroup({ radioGroup: new FormControl('16.1.4') });
		form.disable();
		const { getAllByRole } = await render(
			`<form [formGroup]="form">
				<div brnRadioGroup formControlName="radioGroup">
					<brn-radio value="16.1.4">16.1.4</brn-radio>
					<brn-radio value="16.0.0">16.0.0</brn-radio>
					<brn-radio value="15.3.0">15.3.0</brn-radio>
				</div>
			</form>`,
			{ imports: [ReactiveFormsModule, ...BrnRadioGroupImports], componentProperties: { form } },
		);
		getAllByRole('radio').forEach((button) => expect(button).toBeDisabled());
	});

	it('marks the label of the group with the disabled state [ng-rg-16]', async () => {
		const { getByText, rerender, fixture } = await render(
			`<label for="plan">Plan</label>
			<div brnRadioGroup id="plan" [disabled]="disabled"><brn-radio value="a">A</brn-radio></div>`,
			{ imports: [...BrnRadioGroupImports], componentProperties: { disabled: false } },
		);
		await fixture.whenStable();
		const label = getByText('Plan');
		expect(label).toHaveAttribute('data-disabled', 'false');
		await rerender({ componentProperties: { disabled: true } });
		expect(label).toHaveAttribute('data-disabled', 'true');
	});
});
