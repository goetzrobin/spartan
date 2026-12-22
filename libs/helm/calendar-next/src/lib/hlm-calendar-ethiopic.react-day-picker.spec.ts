import { brnEthiopicNumerals, provideEthiopicDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import { hlmCalendarFormatNumber, HlmCalendarImports } from '../index';

describe('Ethiopic years of the year select', () => {
	const years = (): readonly (string | undefined)[] =>
		[...screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' }).options].map((option) =>
			option.textContent?.trim(),
		);
	const renderYears = (startMonth: Date, endMonth: Date) =>
		render(
			`<hlm-calendar captionLayout="dropdown-years" [month]="startMonth" [startMonth]="startMonth" [endMonth]="endMonth" />`,
			{
				imports: [...HlmCalendarImports],
				providers: [provideEthiopicDateAdapter()],
				componentProperties: { startMonth, endMonth },
			},
		);

	it('returns the Ethiopic years within the interval [rdp-700]', async () => {
		await renderYears(new Date(2021, 8, 11), new Date(2024, 8, 10));
		expect(years()).toEqual(['2014', '2015', '2016']);
	});

	it('returns empty array when end precedes start: the select keeps the shown year [rdp-701]', async () => {
		await renderYears(new Date(2023, 8, 12), new Date(2023, 8, 11));
		expect(years()).toEqual(['2016']);
	});
});

describe('formatNumber', () => {
	it.each([
		[123, '123'],
		[1234, '1234'],
		[12345, '12345'],
	])('formats %i using latin numerals: without a group separator [rdp-717]', (value, expected) => {
		expect(hlmCalendarFormatNumber(value, undefined)).toBe(expected);
		expect(hlmCalendarFormatNumber(value, 'latn')).toBe(expected);
	});

	it.each([
		[0, '-', '0'],
		[-123, '-፻፳፫', '-123'],
		[-1234, '-፲፪፻፴፬', '-1234'],
	])('formats %i using geez and latin numerals: without a group separator [rdp-718]', (value, geez, latin) => {
		expect(brnEthiopicNumerals(value)).toBe(geez);
		expect(hlmCalendarFormatNumber(value, 'latn')).toBe(latin);
	});
});

describe('am-ET locale', () => {
	const renderWeeks = (firstWeekContainsDate: 1 | 4) =>
		render(
			`<hlm-calendar locale="am-ET" [weekStartsOn]="1" [firstWeekContainsDate]="rule" showWeekNumber [month]="month" />`,
			{
				imports: [...HlmCalendarImports],
				providers: [provideEthiopicDateAdapter()],
				componentProperties: { month: new Date(2022, 8, 11), rule: firstWeekContainsDate },
			},
		);

	it('options are set (weekStartsOn, firstWeekContainsDate) [rdp-778]', async () => {
		await renderWeeks(1);
		const weekdays = [...document.querySelectorAll('th[abbr]')].map((header) => header.getAttribute('abbr'));
		expect(weekdays.filter((name) => name === 'ሰኞ' || name === 'እሑድ')).toEqual(['ሰኞ', 'እሑድ']);
		expect(screen.getAllByRole('rowheader')[0]).toHaveTextContent('01');
	});

	it('counts Meskerem 1, 2015, a Sunday, into the last week of 2014 when the first week contains the fourth', async () => {
		await renderWeeks(4);
		const weeks = screen.getAllByRole('rowheader');
		expect(weeks[0]).not.toHaveTextContent('01');
		expect(weeks[1]).toHaveTextContent('01');
	});
});
