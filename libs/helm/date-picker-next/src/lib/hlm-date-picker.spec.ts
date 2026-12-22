import { provideBrnDatePickerConfig } from '@spartan-ng/brain/date-picker-next';
import { render, screen } from '@testing-library/angular';

import { HlmDatePickerImports, provideHlmDatePickerConfig } from '../index';
import { inputGroup, shown, trigger } from './hlm-date-picker-host.test';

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
