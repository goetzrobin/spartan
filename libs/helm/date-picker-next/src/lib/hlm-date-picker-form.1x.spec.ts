import { FormControl, FormGroup, Validators } from '@angular/forms';
import { screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { popup, shown, trigger } from './hlm-date-picker-host.test';

const dateForm = () => new FormGroup({ date: new FormControl<Date | null>(null, Validators.required) });

const inField = (picker: string): string => `
	<form [formGroup]="form">
		<div hlmField data-testid="field">
			<label hlmFieldLabel>Date *</label>
			${picker}
			<p hlmFieldDescription data-testid="description">Pick a date for the event.</p>
			<hlm-field-error>Select a date to continue.</hlm-field-error>
		</div>
		<button type="submit">Save</button>
	</form>`;

const picker = `<hlm-date-picker formControlName="date">${trigger('')}${popup('captionLayout="dropdown"')}</hlm-date-picker>`;

const element = (testId: string): HTMLElement => screen.getByTestId(testId);

describe('HlmDatePicker form integration', () => {
	it('propagates description/error ids to the date picker [old-dp-4]', async () => {
		const form = dateForm();
		await shown(inField(picker), { form });
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));
		await vi.waitFor(() => {
			const describedBy = element('trigger').getAttribute('aria-describedby')?.split(' ') ?? [];
			expect(element('description').id).not.toBe('');
			expect(screen.getByRole('alert').id).not.toBe('');
			expect(describedBy).toContain(element('description').id);
			expect(describedBy).toContain(screen.getByRole('alert').id);
		});
		expect(form.invalid).toBe(true);
	});

	it('does not mark the calendar month/year selects as invalid when the date picker is invalid [old-dp-5]', async () => {
		await shown(inField(picker), { form: dateForm() });
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));
		await vi.waitFor(() => expect(element('trigger')).toHaveAttribute('aria-invalid', 'true'));
		await userEvent.click(element('trigger'));
		await screen.findByTestId('popup');
		const selects = screen.getAllByRole('combobox');
		expect(selects).toHaveLength(2);
		for (const select of [...selects, element('calendar')]) {
			expect(select).not.toHaveAttribute('aria-invalid');
			expect(select).not.toHaveAttribute('data-matches-spartan-invalid');
			expect(select).not.toHaveAttribute('data-invalid');
		}
	});

	it('marks the field host as invalid when the trigger is opened then closed [old-dp-6]', async () => {
		const form = dateForm();
		await shown(inField(picker).replace('hlmField ', 'hlmField validationMode="onBlur" '), {
			form,
		});
		expect(element('field')).not.toHaveAttribute('data-matches-spartan-invalid');
		await userEvent.click(element('trigger'));
		await screen.findByTestId('popup');
		await userEvent.click(element('trigger'));
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
		screen.getByRole('button', { name: 'Save' }).focus();
		expect(form.controls.date.touched).toBe(true);
		expect(form.invalid).toBe(true);
		await vi.waitFor(() => expect(element('field')).toHaveAttribute('data-matches-spartan-invalid', 'true'));
		expect(element('field')).toHaveAttribute('data-invalid');
	});
});
