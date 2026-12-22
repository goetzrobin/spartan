import { provideBuddhistDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import { type HlmCalendarFormatters, HlmCalendarImports, type HlmCalendarNumerals } from '../index';

interface Shown {
	readonly locale: string;
	readonly numerals: HlmCalendarNumerals;
	readonly month: Date;
	readonly formatters: Partial<HlmCalendarFormatters<Date>>;
}

const show = (shown: Partial<Shown>) =>
	render(
		`<hlm-calendar calendar="buddhist" captionLayout="dropdown-years" [locale]="locale" [numerals]="numerals" [month]="month" [today]="month" [formatters]="formatters" />`,
		{
			imports: [...HlmCalendarImports],
			providers: [provideBuddhistDateAdapter()],
			componentProperties: {
				locale: 'en-US',
				numerals: 'latn',
				month: new Date(2024, 11, 1),
				formatters: {},
				...shown,
			},
		},
	);

const caption = (): HTMLElement => screen.getByRole('grid');
const yearSelect = (): HTMLSelectElement => screen.getByRole('combobox', { name: 'Choose the Year' });

describe('buddhist format', () => {
	it('LLLL y uses BE year [rdp-676]', async () => {
		await show({});
		expect(caption()).toHaveAccessibleName(/2567$/);
	});

	it('yyyy token is BE year [rdp-677]', async () => {
		await show({});
		expect(yearSelect().selectedOptions[0]?.textContent?.trim()).toBe('2567');
	});

	it('PPP keeps text and replaces year [rdp-678]', async () => {
		await show({});
		expect(screen.getByRole('button', { name: 'Sunday, December 22, 2567' })).toBeInTheDocument();
	});
});

describe('Buddhist DayPicker', () => {
	it('renders Thai month caption and Buddhist Era year by default [rdp-679]', async () => {
		await show({ locale: 'th', numerals: 'thai' });
		expect(caption()).toHaveAccessibleName('ธันวาคม ๒๕๖๗');
	});

	it('renders English month caption with Latin digits when requested [rdp-680]', async () => {
		await show({});
		expect(caption()).toHaveAccessibleName('December 2567');
	});

	it('applies dateLib overrides after Buddhist defaults [rdp-681]', async () => {
		await show({ formatters: { formatCaption: () => 'custom caption' } });
		expect(caption()).toHaveAccessibleName('custom caption');
	});

	it('getDateLib formats Buddhist Era years: as a key with the month from 0 [rdp-682]', async () => {
		await show({});
		const first = document.querySelector('button[data-today]');
		expect(first?.getAttribute('data-brn-calendar-day')).toBe('2567-11-1');
	});
});

describe('HlmCalendar (react-day-picker Buddhist examples)', () => {
	it('should render BE year with Thai digits in caption [rdp-414]', async () => {
		await show({ locale: 'th', numerals: 'thai', month: new Date(2024, 11, 22) });
		expect(caption()).toHaveAccessibleName('ธันวาคม ๒๕๖๗');
	});

	it('should render December 2567 (BE) with latin digits [rdp-415]', async () => {
		await render(
			`<hlm-calendar calendar="buddhist" numerals="latn" showWeekNumber [showOutsideDays]="true" [today]="today" />`,
			{
				imports: [...HlmCalendarImports],
				providers: [provideBuddhistDateAdapter()],
				componentProperties: { today: new Date(2024, 11, 22) },
			},
		);
		expect(caption()).toHaveAccessibleName('December 2567');
		expect(screen.getAllByRole('rowheader').length).toBeGreaterThan(0);
	});
});
