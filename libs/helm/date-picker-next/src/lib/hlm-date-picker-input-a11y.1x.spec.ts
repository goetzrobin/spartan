import { signal } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { screen } from '@testing-library/angular';
import { field, inputGroup, popup, shown } from './hlm-date-picker-host.test';

const required = () => new FormControl<Date | null>(null, Validators.required);

const picker = (attributes: string): string =>
	`<hlm-date-picker data-testid="picker" [formControl]="control">${inputGroup(attributes)}${popup()}</hlm-date-picker>`;

const NAMED = `[aria-label]="'Departure date'" [aria-labelledby]="'departure-label'" [aria-describedby]="'departure-hint'" [aria-invalid]="override()"`;

describe('HlmDatePickerInput accessibility', () => {
	it('forwards ARIA attributes to the inner input instead of the host [old-dp-7]', async () => {
		await shown(picker(NAMED), { control: required(), override: signal(undefined) });
		expect(field()).toHaveAttribute('aria-label', 'Departure date');
		expect(field()).toHaveAttribute('aria-labelledby', 'departure-label');
		expect(field()).toHaveAttribute('aria-describedby', 'departure-hint');
		for (const host of [screen.getByTestId('picker'), screen.getByTestId('group')]) {
			for (const name of ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid']) {
				expect(host).not.toHaveAttribute(name);
			}
		}
	});

	it('announces invalid only once the error state matcher reports it [old-dp-8]', async () => {
		const control = required();
		await shown(picker(NAMED), { control, override: signal(undefined) });
		expect(field()).not.toHaveAttribute('aria-invalid');
		control.markAsTouched();
		await vi.waitFor(() => expect(field()).toHaveAttribute('aria-invalid', 'true'));
	});

	it('lets the consumer override aria-invalid [old-dp-9]', async () => {
		const control = required();
		const override = signal<boolean | undefined>(undefined);
		await shown(picker(NAMED), { control, override });
		control.setValue(new Date(2026, 0, 1));
		override.set(true);
		await vi.waitFor(() => expect(field()).toHaveAttribute('aria-invalid', 'true'));
	});

	it('merges the consumer description with the field description [old-dp-10]', async () => {
		await shown(
			`<div hlmField>${picker('aria-describedby="departure-hint"')}<p hlmFieldDescription data-testid="description">Pick a weekday.</p></div>`,
			{ control: required() },
		);
		const description = screen.getByTestId('description');
		expect(description.id).not.toBe('');
		expect(field().getAttribute('aria-describedby')?.split(' ')).toEqual(['departure-hint', description.id]);
	});

	it('keeps a consumer aria-invalid="false" over the error state matcher [old-dp-11]', async () => {
		const control = required();
		await shown(picker('[aria-invalid]="override()"'), { control, override: signal(false) });
		control.markAsTouched();
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-invalid'));
		expect(field()).not.toHaveAttribute('aria-invalid', 'true');
	});

	it('is announced as invalid when forced invalid [old-dp-12]', async () => {
		await shown(`<hlm-date-picker>${inputGroup('aria-invalid="true"')}</hlm-date-picker>`);
		expect(field()).toHaveAttribute('aria-invalid', 'true');
		expect(field()).toHaveAttribute('data-matches-spartan-invalid', 'true');
	});
});
