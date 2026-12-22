import { provideHebrewDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

describe('Hebrew years of the year select', () => {
	const years = (): readonly (string | undefined)[] =>
		[...screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' }).options].map((option) =>
			option.textContent?.trim(),
		);
	const renderYears = (startMonth: Date, endMonth: Date) =>
		render(
			`<hlm-calendar captionLayout="dropdown-years" [month]="startMonth" [startMonth]="startMonth" [endMonth]="endMonth" />`,
			{
				imports: [...HlmCalendarImports],
				providers: [provideHebrewDateAdapter()],
				componentProperties: { startMonth, endMonth },
			},
		);

	it('returns the Hebrew years within the interval [rdp-791]', async () => {
		await renderYears(new Date(2022, 8, 26), new Date(2024, 9, 3));
		expect(years()).toEqual(['5783', '5784', '5785']);
	});

	it('returns empty array when end precedes start: the select keeps the shown year [rdp-792]', async () => {
		await renderYears(new Date(2024, 9, 3), new Date(2023, 8, 16));
		expect(years()).toEqual(['5785']);
	});
});
