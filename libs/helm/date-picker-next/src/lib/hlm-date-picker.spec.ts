import { provideBrnDatePickerConfig } from '@spartan-ng/brain/date-picker-next';
import { render, screen } from '@testing-library/angular';

import { userEvent } from 'vitest/browser';
import { HlmDatePickerImports, provideHlmDatePickerConfig } from '../index';
import { inputGroup, popup, shown, trigger } from './hlm-date-picker-host.test';

const june = new Date(2024, 5, 15);

describe('hlm-date-picker', () => {
	it('gives the class of the wide trigger only to a trigger outside an input group', async () => {
		await shown(`<hlm-date-picker>${inputGroup()}${trigger()}</hlm-date-picker>`);
		expect(screen.getByTestId('trigger')).toHaveClass('spartan-date-picker-trigger');
		expect(screen.getByRole('button', { name: 'Open calendar' })).not.toHaveClass('spartan-date-picker-trigger');
	});

	it('submits the day in the ISO format under its name', async () => {
		await shown(`<form><hlm-date-picker name="day" [defaultValue]="june">${trigger()}</hlm-date-picker></form>`, {
			june,
		});
		const form = document.querySelector('form');
		if (form === null) throw new Error('no form');
		expect(new FormData(form).getAll('day')).toEqual(['2024-06-15']);
	});

	it.each([
		['Pacific/Kiritimati', '2024-06-16'],
		['Pacific/Pago_Pago', '2024-06-14'],
	])('submits the day of its time zone (%s)', async (zone, day) => {
		await shown(
			`<form><hlm-date-picker name="day" [timeZone]="zone" [defaultValue]="instant">${trigger()}</hlm-date-picker></form>`,
			{ zone, instant: new Date(Date.UTC(2024, 5, 15, day.endsWith('16') ? 12 : 9)) },
		);
		const form = document.querySelector('form');
		if (form === null) throw new Error('no form');
		expect(new FormData(form).getAll('day')).toEqual([day]);
	});

	it('offers the years of its first and last month, also those the calendar would leave out', async () => {
		await shown(
			`<hlm-date-picker [startMonth]="first" [endMonth]="last" [defaultValue]="june">
				${trigger()}${popup('captionLayout="dropdown" [today]="june"')}
			</hlm-date-picker>`,
			{ june, first: new Date(1900, 0, 1), last: new Date(2030, 11, 1) },
		);
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('calendar');
		const years = Array.from(document.querySelectorAll('hlm-calendar select'), (select) =>
			Array.from(select.querySelectorAll('option'), (option) => option.textContent?.trim()),
		).find((options) => options.includes('2024'));
		expect([years?.at(0), years?.at(-1), years?.length]).toEqual(['1900', '2030', 131]);
	});

	it('takes its formats from the helm config, then the brain config', async () => {
		await render(`<hlm-date-picker [defaultValue]="june">${trigger()}</hlm-date-picker>`, {
			imports: [...HlmDatePickerImports],
			componentProperties: { june },
			providers: [
				provideBrnDatePickerConfig<Date>({ displayFormat: () => 'brain' }),
				provideHlmDatePickerConfig<Date>({ displayFormat: (date) => `helm ${date.getDate()}` }),
			],
		});
		expect(screen.getByTestId('trigger')).toHaveTextContent('helm 15');
	});
});
