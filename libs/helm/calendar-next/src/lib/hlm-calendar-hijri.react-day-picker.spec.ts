import { TestBed } from '@angular/core/testing';
import { provideHijriDateAdapter } from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import {
	type HlmCalendarFormatters,
	HlmCalendarImports,
	type HlmCalendarNumerals,
	type HlmCalendarWeekdayFormat,
} from '../index';

interface Shown {
	readonly locale: string;
	readonly numerals: HlmCalendarNumerals;
	readonly month: Date;
	readonly startMonth: Date | undefined;
	readonly endMonth: Date | undefined;
	readonly captionLayout: 'label' | 'dropdown-years';
	readonly weekdayFormat: HlmCalendarWeekdayFormat;
	readonly formatters: Partial<HlmCalendarFormatters<Date>>;
}

const ramadan8 = new Date(2025, 2, 8);

const show = (shown: Partial<Shown>) =>
	render(
		`<hlm-calendar
			calendar="islamic-umalqura"
			[locale]="locale"
			[numerals]="numerals"
			[month]="month"
			[today]="month"
			[startMonth]="startMonth"
			[endMonth]="endMonth"
			[captionLayout]="captionLayout"
			[weekdayFormat]="weekdayFormat"
			[formatters]="formatters"
		/>`,
		{
			imports: [...HlmCalendarImports],
			providers: [provideHijriDateAdapter()],
			componentProperties: {
				locale: 'en-US',
				numerals: 'latn',
				month: ramadan8,
				startMonth: undefined,
				endMonth: undefined,
				captionLayout: 'label',
				weekdayFormat: 'narrow',
				formatters: {},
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
const years = (): readonly string[] =>
	[...screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' }).options].map(({ text }) => text);

describe('Hijri DayPicker', () => {
	it('applies dateLib overrides after Hijri defaults [rdp-828]', async () => {
		await show({ month: new Date(2025, 2, 1), formatters: { formatCaption: () => 'custom caption' } });
		expect(caption()).toHaveAccessibleName('custom caption');
	});

	it('renders Hijri month caption by default [rdp-829]', async () => {
		await show({ locale: 'ar-SA', numerals: 'arab' });
		expect(caption()).toHaveAccessibleName('رمضان ١٤٤٦');
	});

	it('renders English month names when locale=enUS [rdp-830]', async () => {
		await show({});
		expect(caption()).toHaveAccessibleName('Ramadan 1446');
		expect(today().textContent?.trim()).toBe('8');
	});

	it('uses the same Hijri date for the grid, its caption and its day buttons [rdp-831]', async () => {
		const monthName = new Intl.DateTimeFormat('en-US', { calendar: 'islamic-umalqura', month: 'long' }).format(
			new Date(2029, 7, 25),
		);
		await show({ month: new Date(2029, 7, 11) });
		expect(caption()).toHaveAccessibleName(`${monthName} 1451`);
		const first = screen.getByRole('button', { name: `Today, Saturday, ${monthName} 1, 1451 AH` });
		expect(first.textContent?.trim()).toBe('1');
		expect(first).toBe(today());
	});

	it('renders Latin digits with Arabic locale when numerals=latn [rdp-832]', async () => {
		await show({ locale: 'ar-SA' });
		expect(caption()).toHaveAccessibleName('رمضان 1446');
		expect(today().textContent?.trim()).toBe('8');
	});
});

describe('eachYearOfInterval', () => {
	it('returns inclusive Hijri years [rdp-851]', async () => {
		await show({ captionLayout: 'dropdown-years', startMonth: new Date(2022, 6, 30), endMonth: new Date(2025, 5, 25) });
		expect(years()).toEqual(['1444', '1445', '1446']);
	});

	it('starts returned years from Hijri minimum year [rdp-852]', async () => {
		const end = new Date(1925, 6, 23);
		await show({ captionLayout: 'dropdown-years', month: end, startMonth: new Date(1900, 0, 1), endMonth: end });
		expect(years()).toEqual(['1343', '1344']);
	});

	it('ends returned years at Hijri maximum year [rdp-853]', async () => {
		const start = new Date(2076, 0, 1);
		await show({ captionLayout: 'dropdown-years', month: start, startMonth: start, endMonth: new Date(2100, 0, 1) });
		expect(years()).toEqual(['1499', '1500']);
	});
});

describe('a reversed interval', () => {
	const reversed = { month: new Date(2024, 9, 5), startMonth: ramadan8, endMonth: new Date(2024, 2, 1) };

	it('throws a RangeError: the calendar shows the start month and does not throw [rdp-850]', async () => {
		await show(reversed);
		expect(caption()).toHaveAccessibleName('Ramadan 1446');
	});

	it('returns an empty array: the year select keeps the shown year [rdp-854]', async () => {
		await show({ ...reversed, captionLayout: 'dropdown-years' });
		expect(years()).toEqual(['1446']);
	});
});

describe('hijri format', () => {
	it('formats caption with Hijri month and year [rdp-857]', async () => {
		await show({});
		expect(caption()).toHaveAccessibleName('Ramadan 1446');
	});

	it('keeps localized date order and padding at a month boundary: in the long date of a day [rdp-858]', async () => {
		await show({ month: new Date(2029, 7, 11) });
		expect(today()).toHaveAccessibleName(/^Today, Saturday, .+ 1, 1451 AH$/);
		TestBed.resetTestingModule();
		await show({ month: new Date(2029, 7, 11), locale: 'en-GB' });
		expect(today()).toHaveAccessibleName(/^Today, Saturday,? 1 .+ 1451 AH$/);
	});

	it('formats day token in range [rdp-859]', async () => {
		await show({});
		expect(today().textContent?.trim()).toBe('8');
	});

	it('formats narrow weekday token used for weekday headers [rdp-860]', async () => {
		await show({});
		expect(document.querySelector('th[abbr="Saturday"]')?.textContent?.trim()).toBe('S');
	});

	it('falls back to Gregorian numeric tokens: a date outside the range shows the last month [rdp-861]', async () => {
		await show({ month: new Date(2100, 0, 1) });
		expect(caption()).toHaveAccessibleName(/1500$/);
		const last = document.querySelector('button[data-brn-calendar-day="1500-11-30"]');
		expect(last?.textContent?.trim()).toBe('30');
	});

	it('replaces digits using configured numeral system [rdp-862]', async () => {
		await show({ numerals: 'arab' });
		expect(today().textContent?.trim()).toBe('٨');
	});
});

describe('the first month of the Hijri range', () => {
	it('starts its first week on the Sunday before 1 August 1924', async () => {
		await show({ month: new Date(1924, 7, 1), weekdayFormat: 'short' });
		const weekdays = [...document.querySelectorAll('th[abbr]')].map((header) => header.getAttribute('abbr'));
		expect(weekdays[0]).toBe('Sunday');
		expect(today().closest('td')?.cellIndex).toBe(new Date(1924, 7, 1).getDay());
	});
});

describe('hijri format without the calendar in Intl', () => {
	const NativeFormat = Intl.DateTimeFormat;

	const replaceFormat = (create: (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormatOptions): void => {
		const ReplacedFormat = function (
			locales?: Intl.LocalesArgument,
			options: Intl.DateTimeFormatOptions = {},
		): Intl.DateTimeFormat {
			return new NativeFormat(locales, create(options));
		};
		vi.stubGlobal('Intl', Object.create(Intl, { DateTimeFormat: { value: ReplacedFormat } }));
	};
	const refuseHijri = (): void =>
		replaceFormat((options) => {
			if (options.calendar === 'islamic-umalqura') throw new RangeError('Unsupported calendar');
			return options;
		});

	afterEach(() => vi.unstubAllGlobals());

	it('uses the converter when Intl silently falls back to Gregorian: throws, it has no names of its own [rdp-863]', async () => {
		replaceFormat((options) => ({ ...options, calendar: 'gregory' }));
		await expect(show({})).rejects.toThrow(/^The date adapter does not count in the calendar "islamic-umalqura"/);
	});

	it('formats month and year using fallback names: throws the error of Intl [rdp-864]', async () => {
		refuseHijri();
		await expect(show({})).rejects.toThrow('Unsupported calendar');
	});

	it('formats weekday tokens using fallback weekday names: throws the error of Intl [rdp-865]', async () => {
		refuseHijri();
		await expect(show({ weekdayFormat: 'narrow' })).rejects.toThrow('Unsupported calendar');
	});

	it('formats full date style using fallback formatting: throws the error of Intl [rdp-866]', async () => {
		refuseHijri();
		await expect(show({ month: ramadan8 })).rejects.toThrow('Unsupported calendar');
	});

	it('formats time tokens without throwing: throws the error of Intl, and prints no time [rdp-867]', async () => {
		refuseHijri();
		await expect(show({ month: new Date(2025, 2, 8, 14, 30) })).rejects.toThrow('Unsupported calendar');
	});
});

describe('HlmCalendar (react-day-picker Hijri examples)', () => {
	it('renders Ramadan 1446 with Arabic defaults [rdp-499]', async () => {
		await render(`<hlm-calendar calendar="islamic-umalqura" locale="ar-SA" numerals="arab" [today]="today" />`, {
			imports: [...HlmCalendarImports],
			providers: [provideHijriDateAdapter()],
			componentProperties: { today: ramadan8 },
		});
		expect(caption()).toHaveAccessibleName('رمضان ١٤٤٦');
	});

	it('renders Ramadan 1446 with English locale and Latin digits [rdp-500]', async () => {
		await render(
			`<hlm-calendar calendar="islamic-umalqura" locale="en-US" numerals="latn" showWeekNumber [showOutsideDays]="true" [today]="today" />`,
			{
				imports: [...HlmCalendarImports],
				providers: [provideHijriDateAdapter()],
				componentProperties: { today: ramadan8 },
			},
		);
		expect(caption()).toHaveAccessibleName('Ramadan 1446');
		expect(today().textContent?.trim()).toBe('8');
	});
});
