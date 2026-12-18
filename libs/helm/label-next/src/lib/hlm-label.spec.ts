import { provideZonelessChangeDetection } from '@angular/core';
import { HlmField } from '@spartan-ng/helm/field-next';
import { HlmInput } from '@spartan-ng/helm/input-next';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmLabel } from './hlm-label';

const zoneless = { providers: [provideZonelessChangeDetection()] };

describe('HlmLabel', () => {
	it('styles a label and marks its slot', async () => {
		await render(`<label hlmLabel class="custom-class" for="name">Name</label><input id="name" />`, {
			imports: [HlmLabel],
			...zoneless,
		});
		const label = screen.getByText('Name');
		expect(label).toHaveAttribute('data-slot', 'label');
		await expect.element(label).toHaveClass('spartan-label', 'flex', 'items-center', 'select-none', 'custom-class');
		expect(label.id).toBeTruthy();
	});

	it('keeps a consumer id and for, and focuses the control it names when clicked [ng-lbl-2, ng-lbl-4]', async () => {
		await render(`<label hlmLabel id="name-label" for="name">Name</label><input id="name" />`, {
			imports: [HlmLabel],
			...zoneless,
		});
		const label = screen.getByText('Name');
		expect(label).toHaveAttribute('id', 'name-label');
		expect(label).toHaveAttribute('for', 'name');
		await userEvent.click(label);
		expect(screen.getByRole('textbox')).toHaveFocus();
	});

	it('points at the control of the field it is in when no for is given', async () => {
		await render(
			`<div hlmField>
				<label hlmLabel>Email</label>
				<input hlmInput />
			</div>`,
			{ imports: [HlmLabel, HlmField, HlmInput], ...zoneless },
		);
		const input = screen.getByRole('textbox');
		const label = screen.getByText('Email');
		await expect.element(label).toHaveAttribute('for', input.id);
		await expect.element(input).toHaveAttribute('aria-labelledby', label.id);
		expect(input).toHaveAccessibleName('Email');
	});

	it("keeps its for inside a field instead of the id of the field's control [ng-lbl-3]", async () => {
		await render(
			`<div hlmField>
				<label hlmLabel for="other">Email</label>
				<input hlmInput />
			</div>
			<input id="other" aria-label="Other" />`,
			{ imports: [HlmLabel, HlmField, HlmInput], ...zoneless },
		);
		const label = screen.getByText('Email');
		const other = screen.getByRole('textbox', { name: 'Other' });
		await expect.element(label).toHaveAttribute('for', 'other');
		await userEvent.click(label);
		expect(other).toHaveFocus();
	});

	it('follows the disabled state of its field', async () => {
		await render(
			`<div hlmField disabled>
				<label hlmLabel>Email</label>
				<input hlmInput />
			</div>`,
			{ imports: [HlmLabel, HlmField, HlmInput], ...zoneless },
		);
		await expect.element(screen.getByText('Email')).toHaveAttribute('data-disabled', '');
		expect(screen.getByRole('textbox')).toBeDisabled();
	});

	it('renders no for attribute on a non-label element with nativeLabel off and focuses the control on click', async () => {
		await render(
			`<div hlmField>
				<span hlmLabel [nativeLabel]="false">Email</span>
				<input hlmInput />
			</div>`,
			{ imports: [HlmLabel, HlmField, HlmInput], ...zoneless },
		);
		const label = screen.getByText('Email');
		const input = screen.getByRole('textbox');
		expect(label).not.toHaveAttribute('for');
		await expect.element(input).toHaveAttribute('aria-labelledby', label.id);
		await userEvent.click(label);
		expect(input).toHaveFocus();
	});
});
