import { type Provider } from '@angular/core';
import {
	provideBuddhistDateAdapter,
	provideEthiopicDateAdapter,
	provideHebrewDateAdapter,
} from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports, type HlmCalendarSystem, provideHlmCalendarConfig } from '../index';
import { hlmCalendarWithoutEra } from './hlm-calendar.system';

interface Shown {
	readonly calendar: HlmCalendarSystem | undefined;
	readonly locale: string;
	readonly month: Date;
	readonly timeZone: string | undefined;
}

const show = (shown: Shown, providers: Provider[], captionLayout = 'label') =>
	render(
		`<hlm-calendar [calendar]="calendar" [locale]="locale" [month]="month" [today]="month" [timeZone]="timeZone" [captionLayout]="captionLayout" />`,
		{
			imports: [...HlmCalendarImports],
			providers,
			componentProperties: { ...shown, captionLayout },
		},
	);

const optionsOf = (name: string): readonly (string | undefined)[] =>
	[...screen.getByRole<HTMLSelectElement>('combobox', { name }).options].map((option) => option.textContent?.trim());

describe('the calendar setting of hlm-calendar', () => {
	it('names the months of the Gregorian calendar when it is not set', async () => {
		await show({ calendar: undefined, locale: 'en-US', month: new Date(2024, 11, 1), timeZone: undefined }, []);
		expect(screen.getByRole('grid')).toHaveAccessibleName('December 2024');
	});

	it('takes the calendar from the config', async () => {
		await show({ calendar: undefined, locale: 'en-US', month: new Date(2024, 11, 1), timeZone: undefined }, [
			provideBuddhistDateAdapter(),
			provideHlmCalendarConfig({ calendar: 'buddhist' }),
		]);
		expect(screen.getByRole('grid')).toHaveAccessibleName('December 2567');
	});

	it('lets the input win over the config', async () => {
		await show({ calendar: 'hebrew', locale: 'en-US', month: new Date(2024, 9, 3), timeZone: undefined }, [
			provideHebrewDateAdapter(),
			provideHlmCalendarConfig({ calendar: 'buddhist' }),
		]);
		expect(screen.getByRole('grid')).toHaveAccessibleName('Tishri 5785');
	});

	it.each([
		['hebrew', 'he', new Date(2024, 9, 3), provideHebrewDateAdapter(), 'Today, יום חמישי, 1 בתשרי 5785'],
		['hebrew', 'en-US', new Date(2024, 9, 3), provideHebrewDateAdapter(), 'Today, Thursday, 1 Tishri 5785'],
		['buddhist', 'en-US', new Date(2024, 1, 29), provideBuddhistDateAdapter(), 'Today, Thursday, February 29, 2567'],
		['ethiopic', 'en-US', new Date(2024, 8, 10), provideEthiopicDateAdapter(), 'Today, Tuesday, Pagumen 5, 2016'],
	] as const)(
		'names a day of the %s calendar in %s without an era',
		async (calendar, locale, month, provider, name) => {
			await show({ calendar, locale, month, timeZone: undefined }, [provider]);
			expect(screen.getByRole('button', { name })).toBeInTheDocument();
		},
	);

	it('names the thirteen months of a Hebrew leap year in the month select', async () => {
		await show(
			{ calendar: 'hebrew', locale: 'en-US', month: new Date(2024, 1, 12), timeZone: undefined },
			[provideHebrewDateAdapter()],
			'dropdown',
		);
		expect(optionsOf('Choose the Month')).toEqual([
			'Tishri',
			'Heshvan',
			'Kislev',
			'Tevet',
			'Shevat',
			'Adar I',
			'Adar II',
			'Nisan',
			'Iyar',
			'Sivan',
			'Tamuz',
			'Av',
			'Elul',
		]);
	});

	it('names the short thirteenth month of the Ethiopic year', async () => {
		await show(
			{ calendar: 'ethiopic', locale: 'en-US', month: new Date(2024, 8, 6), timeZone: undefined },
			[provideEthiopicDateAdapter()],
			'dropdown',
		);
		const months = optionsOf('Choose the Month');
		expect(months).toHaveLength(13);
		expect(months[12]).toBe('Pagumen');
		expect(new Set(months).size).toBe(13);
	});

	it.each(['Pacific/Kiritimati', 'Etc/GMT+12', 'Asia/Kolkata'])('names the days in the zone %s', async (timeZone) => {
		const noonUtc = new Date('2024-10-03T10:30:00.000Z');
		await show({ calendar: 'hebrew', locale: 'en-US', month: noonUtc, timeZone }, [provideHebrewDateAdapter()]);
		const shown = timeZone === 'Etc/GMT+12' ? 'Elul 5784' : 'Tishri 5785';
		expect(screen.getByRole('grid')).toHaveAccessibleName(shown);
		expect(
			screen.getByRole('button', {
				name: timeZone === 'Asia/Kolkata' ? 'Today, Thursday, 1 Tishri 5785' : 'Thursday, 1 Tishri 5785',
			}),
		).toBeInTheDocument();
	});

	it.each([
		['hu', provideHebrewDateAdapter(), 'hebrew', new Date(2024, 9, 3), '5785. Tisri'],
		['ru', provideBuddhistDateAdapter(), 'buddhist', new Date(2024, 11, 1), 'декабрь 2567 г.'],
		['te', provideBuddhistDateAdapter(), 'buddhist', new Date(2024, 9, 1), 'అక్టోబర్ 2567'],
		['tr', provideBuddhistDateAdapter(), 'buddhist', new Date(2024, 11, 1), 'Aralık 2567'],
	] as const)(
		'drops the era, keeps the rest of the caption and prints the year of the calendar in %s',
		async (locale, provider, calendar, month, name) => {
			await show({ calendar, locale, month, timeZone: undefined }, [provider]);
			const texts = [...document.querySelectorAll('[brnCalendarLabel]')].map((label) => label.textContent?.trim());
			expect(texts).toEqual([name]);
			for (const day of document.querySelectorAll('button[data-brn-calendar-day]')) {
				expect(day.getAttribute('aria-label')).toMatch(/^\S.*\S$/);
			}
		},
	);

	it('drops the brackets around an era, as Intl writes it in Uzbek outside Chromium', () => {
		const parts = hlmCalendarWithoutEra([
			{ type: 'year', value: '2567' },
			{ type: 'literal', value: ' (' },
			{ type: 'era', value: 'BE' },
			{ type: 'literal', value: '), ' },
			{ type: 'month', value: 'dekabr' },
		]);
		expect(parts.map((part) => part.value).join('')).toBe('2567, dekabr');
	});

	it('throws when the date adapter counts in another calendar', async () => {
		await expect(
			show({ calendar: 'hebrew', locale: 'en-US', month: new Date(2024, 9, 20), timeZone: undefined }, []),
		).rejects.toThrow(/^The date adapter does not count in the calendar "hebrew"\..*Fix: provide the date adapter/);
	});

	it('prints the week numbers in Ethiopic numbers too, whatever digits the locale has', async () => {
		await render(
			`<hlm-calendar calendar="ethiopic" locale="ar-EG" numerals="geez" showWeekNumber [month]="month" [today]="month" />`,
			{
				imports: [...HlmCalendarImports],
				providers: [provideEthiopicDateAdapter()],
				componentProperties: { month: new Date(2023, 8, 12) },
			},
		);
		expect(screen.getAllByRole('rowheader')[0]?.textContent?.trim()).toBe('፩');
		expect(screen.getByRole('grid')).toHaveAccessibleName(/፳፻፲፮/);
	});
});
