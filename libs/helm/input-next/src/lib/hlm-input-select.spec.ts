import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmInput } from './hlm-input';

@Component({
	selector: 'hlm-input-select-host',
	imports: [HlmInput, HlmFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmField #field="brnField">
			<label hlmFieldLabel [for]="field.controlId()">Size</label>
			<select hlmInput [formControl]="control">
				<option value="s">Small</option>
				<option value="l">Large</option>
			</select>
		</div>
	`,
})
class SelectHost {
	public readonly control = new FormControl('l');
}

describe('HlmInput on a native select', () => {
	it('shows the value of the control and writes the chosen one', async () => {
		const { fixture } = await render(SelectHost);
		const select = screen.getByRole('combobox');
		expect(select).toHaveValue('l');

		await userEvent.selectOptions(select, 's');
		expect(fixture.componentInstance.control.value).toBe('s');
		expect(select).toHaveAttribute('data-dirty', '');
	});

	it('is disabled with the control', async () => {
		const { fixture } = await render(SelectHost);
		const select = screen.getByRole('combobox');
		expect(select).toBeEnabled();

		fixture.componentInstance.control.disable();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(select).toBeDisabled();
		expect(select).toHaveAttribute('data-disabled', '');
	});

	it('is the control the label of the field points to', async () => {
		await render(SelectHost);
		const select = screen.getByRole('combobox', { name: 'Size' });
		expect(select.id).not.toBe('');
		expect(screen.getByText('Size')).toHaveAttribute('for', select.id);
	});
});
