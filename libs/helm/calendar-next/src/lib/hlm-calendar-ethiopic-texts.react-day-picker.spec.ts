import { TestBed } from '@angular/core/testing';
import { provideEthiopicDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import {
	type HlmCalendarFormatters,
	HlmCalendarImports,
	type HlmCalendarLabelsInput,
	type HlmCalendarNumerals,
} from '../index';

interface Shown {
	readonly locale: string;
	readonly numerals: HlmCalendarNumerals | undefined;
	readonly month: Date;
	readonly value: Date | null;
	readonly captionLayout: 'label' | 'dropdown' | 'dropdown-months';
	readonly weekdayFormat: 'narrow' | 'short';
	readonly formatters: Partial<HlmCalendarFormatters<Date>>;
	readonly labels: HlmCalendarLabelsInput<Date>;
}

const tahsas2017 = new Date(2024, 11, 22);
const megabit6 = new Date(2024, 2, 15);

const show = (shown: Partial<Shown>) =>
	render(
		`<hlm-calendar
			calendar="ethiopic"
			mode="single"
			[locale]="locale"
			[numerals]="numerals"
			[month]="month"
			[today]="month"
			[value]="value"
			[captionLayout]="captionLayout"
			[weekdayFormat]="weekdayFormat"
			[formatters]="formatters"
			[labels]="labels"
		/>`,
		{
			imports: [...HlmCalendarImports],
			providers: [provideEthiopicDateAdapter()],
			componentProperties: {
				locale: 'am-ET',
				numerals: undefined,
				month: megabit6,
				value: null,
				captionLayout: 'label',
				weekdayFormat: 'short',
				formatters: {},
				labels: {},
				...shown,
			},
		},
	);

const caption = (): HTMLElement => screen.getByRole('grid');
const today = (): HTMLElement => {
	const day = document.querySelector<HTMLElement>('button[data-today]');
	if (day === null) throw new Error('no day is today');
	return day;
};
const shownYear = (): string | undefined =>
	screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' }).selectedOptions[0]?.text;

describe('Ethiopic DayPicker', () => {
	it('applies dateLib overrides after Ethiopic defaults [rdp-683]', async () => {
		await show({ month: new Date(2024, 8, 10), formatters: { formatCaption: () => 'custom caption' } });
		expect(caption()).toHaveAccessibleName('custom caption');
	});

	it('renders Amharic month with Geez numerals by default: with the month name of Intl [rdp-684]', async () => {
		await show({ month: tahsas2017, numerals: 'geez' });
		expect(caption()).toHaveAccessibleName('ታኅሣሥ ፳፻፲፯');
		expect(today().textContent?.trim()).toBe('፲፫');
	});

	it('renders English month with Latin digits and English weekdays when locale=enUS, numerals=latn [rdp-685]', async () => {
		await show({ month: tahsas2017, locale: 'en-US', numerals: 'latn' });
		expect(caption()).toHaveAccessibleName('Tahsas 2017');
		expect(screen.getAllByRole('button', { name: /Friday,/ }).length).toBeGreaterThan(0);
	});

	it('dropdown caption shows year without day/month parts [rdp-686]', async () => {
		await show({ month: new Date(2024, 8, 10), captionLayout: 'dropdown', numerals: 'geez' });
		const dropdowns = screen.getAllByRole<HTMLSelectElement>('combobox');
		expect(dropdowns.length).toBeGreaterThan(1);
		const labels = [...(dropdowns[1]?.options ?? [])].map((option) => option.text);
		expect(labels.length).toBeGreaterThan(0);
		expect(labels.filter((label) => !/^[፩-፼]+$/.test(label))).toEqual([]);
		TestBed.resetTestingModule();
		await show({ month: new Date(2024, 8, 10), captionLayout: 'dropdown-months', numerals: 'geez' });
		const year = [...document.querySelectorAll('span')]
			.map((span) => span.textContent?.trim())
			.find((text) => /^[፩-፼]+$/.test(text ?? ''));
		expect(year).toBe('፳፻፲፮');
	});
});

describe('format', () => {
	it('should format Ethiopian month names correctly: the day has the punctuation of Intl [rdp-708]', async () => {
		await show({});
		expect(caption()).toHaveAccessibleName('መጋቢት 2016');
		expect(today()).toHaveAccessibleName('Today, ዓርብ፣ መጋቢት 6 2016');
	});

	it('should format time components correctly: a day has no time of day [rdp-709]', async () => {
		const afternoon = new Date(2024, 2, 15, 14, 30);
		await show({ month: afternoon, value: afternoon, locale: 'en-US' });
		expect(today()).toHaveAccessibleName('Today, Friday, Megabit 6, 2016, selected');
		expect(today().textContent?.trim()).toBe('6');
	});

	it('should format full date with Ethiopian day names: with the punctuation of Intl [rdp-710]', async () => {
		await show({ weekdayFormat: 'narrow' });
		expect(today()).toHaveAccessibleName('Today, ዓርብ፣ መጋቢት 6 2016');
		expect(document.querySelector('th[abbr="ዓርብ"]')?.textContent?.trim()).toBe('ዓ');
	});

	it('should format year tokens without month/day: the four digits and the Geez year [rdp-711]', async () => {
		await show({ captionLayout: 'dropdown' });
		expect(shownYear()).toBe('2016');
		TestBed.resetTestingModule();
		await show({ captionLayout: 'dropdown', numerals: 'geez' });
		expect(shownYear()).toBe('፳፻፲፮');
	});

	it('should preserve whitespace around year tokens: a year has none [rdp-712]', async () => {
		await show({ locale: 'en-US' });
		expect(today().getAttribute('aria-label')).toMatch(/, 2016$/);
	});

	it('should format in English when enUS locale is passed [rdp-713]', async () => {
		await show({ locale: 'en-US', weekdayFormat: 'narrow' });
		expect(caption()).toHaveAccessibleName('Megabit 2016');
		expect(today()).toHaveAccessibleName('Today, Friday, Megabit 6, 2016');
		expect(document.querySelector('th[abbr="Friday"]')?.textContent?.trim()).toBe('F');
	});

	it('should Latinize month with numerals=latn even with amET locale: the month stays Amharic [rdp-714]', async () => {
		await show({ numerals: 'latn' });
		expect(caption()).toHaveAccessibleName('መጋቢት 2016');
	});

	it('should format with Geez digits when numerals=geez and enUS locale [rdp-715]', async () => {
		await show({ locale: 'en-US', numerals: 'geez' });
		expect(caption()).toHaveAccessibleName('Megabit ፳፻፲፮');
	});

	it('should format date: as a key with the month from 0 [rdp-707]', async () => {
		await show({});
		expect(today().getAttribute('data-brn-calendar-day')).toBe('2016-6-6');
		expect(today().getAttribute('data-brn-calendar-month')).toBe('2016-6-1');
		expect(today().textContent?.trim()).toBe('6');
	});
});

describe('am-ET locale', () => {
	it('Ethiopic time formatting uses locale code: a day has no time of day [rdp-779]', async () => {
		const afternoon = new Date(2017, 0, 1, 14, 30);
		await show({ month: afternoon, value: afternoon });
		expect(today()).toHaveAccessibleName('Today, እሑድ፣ ታኅሣሥ 23 2009, selected');
	});

	it('exposes DayPicker labels: English until the app sets them [rdp-781]', async () => {
		await show({});
		expect(screen.getByRole('button', { name: 'Go to the next month' })).toBeInTheDocument();
		TestBed.resetTestingModule();
		await show({ labels: { nextMonthLabel: 'ወደ ቀጣይ ወር ይሂዱ' } });
		expect(screen.getByRole('button', { name: 'ወደ ቀጣይ ወር ይሂዱ' })).toBeInTheDocument();
	});

	it('labelDayButton prefixes today label in Amharic [rdp-782]', async () => {
		await show({
			labels: { labelDayButton: (date, marks) => `${marks.today ? 'ዛሬ፣ ' : ''}${date.getDate()}` },
		});
		expect(today()).toHaveAccessibleName('ዛሬ፣ 15');
		expect(screen.getAllByRole('button', { name: /ዛሬ/ })).toHaveLength(1);
	});
});

describe('HlmCalendar (react-day-picker Ethiopic examples)', () => {
	it('should render ታህሳስ ፳፻፲፯: with the month name of Intl [rdp-475]', async () => {
		await show({ month: tahsas2017, numerals: 'geez' });
		expect(caption()).toHaveAccessibleName('ታኅሣሥ ፳፻፲፯');
	});

	it('dropdown layout renders without crashing [rdp-476]', async () => {
		await show({ month: tahsas2017, numerals: 'geez', captionLayout: 'dropdown' });
		expect(caption()).toBeInTheDocument();
		expect(screen.getAllByRole('combobox')).toHaveLength(2);
	});

	it('should render Tahsas 2017 with latin numerals: the locale names the month [rdp-477]', async () => {
		await show({ month: tahsas2017, numerals: 'latn' });
		expect(caption()).toHaveAccessibleName('ታኅሣሥ 2017');
	});
});
