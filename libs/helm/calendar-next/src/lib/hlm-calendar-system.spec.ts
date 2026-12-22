import { type Provider } from '@angular/core';
import {
	provideBuddhistDateAdapter,
	provideEthiopicDateAdapter,
	provideHebrewDateAdapter,
} from '@spartan-ng/brain/date-time';
import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports, type HlmCalendarSystem, provideHlmCalendarConfig } from '../index';

interface Shown {
	readonly calendar: HlmCalendarSystem | undefined;
	readonly locale: string;
	readonly month: Date;
	readonly timeZone?: string;
}

const show = (shown: Shown, providers: Provider[], captionLayout = 'label') =>
	render(
		`<hlm-calendar [calendar]="calendar" [locale]="locale" [month]="month" [today]="month" [timeZone]="timeZone" [captionLayout]="captionLayout" />`,
		{
			imports: [...HlmCalendarImports],
			providers,
			componentProperties: { timeZone: undefined, ...shown, captionLayout },
		},
	);

const optionsOf = (name: string): readonly (string | undefined)[] =>
	[...screen.getByRole<HTMLSelectElement>('combobox', { name }).options].map((option) => option.textContent?.trim());

describe('the calendar setting of hlm-calendar', () => {
	it('names the months of the Gregorian calendar when it is not set', async () => {
		await show({ calendar: undefined, locale: 'en-US', month: new Date(2024, 11, 1) }, []);
		expect(screen.getByRole('grid')).toHaveAccessibleName('December 2024');
	});

	it('takes the calendar from the config', async () => {
		await show({ calendar: undefined, locale: 'en-US', month: new Date(2024, 11, 1) }, [
			provideBuddhistDateAdapter(),
			provideHlmCalendarConfig({ calendar: 'buddhist' }),
		]);
		expect(screen.getByRole('grid')).toHaveAccessibleName('December 2567');
	});

	it('lets the input win over the config', async () => {
		await show({ calendar: 'hebrew', locale: 'en-US', month: new Date(2024, 9, 3) }, [
			provideHebrewDateAdapter(),
			provideHlmCalendarConfig({ calendar: 'buddhist' }),
		]);
		expect(screen.getByRole('grid')).toHaveAccessibleName('Tishri 5785');
	});

	it.each([
		['hebrew', 'he', new Date(2024, 9, 3), provideHebrewDateAdapter(), 'יום חמישי, 1 בתשרי 5785'],
		['hebrew', 'en-US', new Date(2024, 9, 3), provideHebrewDateAdapter(), 'Thursday, 1 Tishri 5785'],
		['buddhist', 'en-US', new Date(2024, 1, 29), provideBuddhistDateAdapter(), 'Thursday, February 29, 2567'],
		['ethiopic', 'en-US', new Date(2024, 8, 10), provideEthiopicDateAdapter(), 'Tuesday, Pagumen 5, 2016'],
	] as const)(
		'names a day of the %s calendar in %s without an era',
		async (calendar, locale, month, provider, name) => {
			await show({ calendar, locale, month }, [provider]);
			expect(screen.getByRole('button', { name })).toBeInTheDocument();
		},
	);

	it('names the thirteen months of a Hebrew leap year in the month select', async () => {
		await show(
			{ calendar: 'hebrew', locale: 'en-US', month: new Date(2024, 1, 12) },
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
			{ calendar: 'ethiopic', locale: 'en-US', month: new Date(2024, 8, 6) },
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
		expect(screen.getByRole('button', { name: 'Thursday, 1 Tishri 5785' })).toBeInTheDocument();
	});
});
