import { provideHebrewDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen, within } from '@testing-library/angular';
import { type HlmCalendarFormatters, HlmCalendarImports } from '../index';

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

describe('Hebrew DayPicker', () => {
	const tishrei5785 = new Date(2024, 9, 3);
	const show = (locale: string, formatters: Partial<HlmCalendarFormatters<Date>> = {}) =>
		render(
			`<hlm-calendar calendar="hebrew" [locale]="locale" [formatters]="formatters" [month]="month" [today]="month" />`,
			{
				imports: [...HlmCalendarImports],
				providers: [provideHebrewDateAdapter()],
				componentProperties: { locale, formatters, month: tishrei5785 },
			},
		);
	const caption = (): HTMLElement => screen.getByRole('grid');

	it('applies dateLib overrides after Hebrew defaults [rdp-783]', async () => {
		await show('he', { formatCaption: () => 'custom caption' });
		expect(caption()).toHaveAccessibleName('custom caption');
	});

	it('renders Hebrew month caption by default [rdp-784]', async () => {
		await show('he');
		expect(caption()).toHaveAccessibleName('תשרי 5785');
	});

	it('renders English month names when locale=enUS [rdp-785]', async () => {
		await show('en-US');
		expect(caption()).toHaveAccessibleName('Tishri 5785');
		expect(screen.getAllByRole('button', { name: /Thursday,/ }).length).toBeGreaterThan(0);
	});

	it('formats caption in Hebrew [rdp-795]', async () => {
		await show('he');
		expect(caption()).toHaveAccessibleName(/5785/);
		expect(caption()).toHaveAccessibleName(/תשר/);
	});

	it('formats caption in English when locale=enUS [rdp-796]', async () => {
		await show('en-US');
		expect(caption()).toHaveAccessibleName('Tishri 5785');
	});

	it('formats PPPP with weekday [rdp-797]', async () => {
		await show('en-US');
		expect(screen.getByRole('button', { name: 'Today, Thursday, 1 Tishri 5785' })).toBeInTheDocument();
	});

	it('formats ISO-like string: as a key with the month from 0 [rdp-798]', async () => {
		await show('en-US');
		const today = document.querySelector('button[data-today]');
		expect(today?.getAttribute('data-brn-calendar-day')).toBe('5785-0-1');
	});

	it('hebrewMonthNumber converts to 1-based: the month keeps its index from 0 [rdp-827]', async () => {
		await render(`<hlm-calendar calendar="hebrew" captionLayout="dropdown" [month]="month" [today]="month" />`, {
			imports: [...HlmCalendarImports],
			providers: [provideHebrewDateAdapter()],
			componentProperties: { month: tishrei5785 },
		});
		const months = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Month' });
		expect(months.selectedOptions[0]?.text).toBe('Tishri');
		expect(months.value).toBe('0');
	});
});

describe('HlmCalendar (react-day-picker Hebrew examples)', () => {
	const show = (locale: string) =>
		render(`<hlm-calendar calendar="hebrew" numerals="latn" [locale]="locale" [today]="today" />`, {
			imports: [...HlmCalendarImports],
			providers: [provideHebrewDateAdapter()],
			componentProperties: { locale, today: new Date(2024, 9, 3) },
		});

	it('renders Hebrew caption with Hebrew locale defaults [rdp-496]', async () => {
		await show('he');
		expect(screen.getByRole('grid')).toHaveAccessibleName('תשרי 5785');
	});

	it('renders every day in Tishri 5785 [rdp-497]', async () => {
		await show('he');
		const grid = screen.getByRole('grid', { name: 'תשרי 5785' });
		const days = within(grid)
			.getAllByRole('gridcell')
			.filter((cell) => cell.querySelector('[data-outside]') === null)
			.map((cell) => cell.textContent?.trim());
		expect(days).toEqual(Array.from({ length: 30 }, (_, index) => `${index + 1}`));
	});

	it('renders English caption when using en-US locale [rdp-498]', async () => {
		await show('en-US');
		expect(screen.getByRole('grid')).toHaveAccessibleName('Tishri 5785');
	});
});
