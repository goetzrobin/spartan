import { TestBed } from '@angular/core/testing';
import { provideEthiopicDateAdapter } from '@spartan-ng/brain/date-time';
import { render } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

interface Week {
	readonly number: string | undefined;
	readonly firstDay: string | null;
}

async function weekOf(date: Date): Promise<Week> {
	TestBed.resetTestingModule();
	const { container } = await render(
		`<hlm-calendar calendar="ethiopic" locale="en-US" showWeekNumber [weekStartsOn]="1" [month]="date" [today]="date" />`,
		{
			imports: [...HlmCalendarImports],
			providers: [provideEthiopicDateAdapter()],
			componentProperties: { date },
		},
	);
	const row = container.querySelector('button[data-today]')?.closest('tr');
	return {
		number: row?.querySelector('[role="rowheader"], th')?.textContent?.trim(),
		firstDay: row?.querySelector('button[data-brn-calendar-day]')?.getAttribute('aria-label') ?? null,
	};
}

describe('getWeek', () => {
	it('should return 1 for first week of year [rdp-721]', async () => {
		expect((await weekOf(new Date(2023, 8, 12))).number).toBe('01');
	});

	it('should handle dates in last month of year to be either 52 or 1 [rdp-722]', async () => {
		expect((await weekOf(new Date(2024, 8, 6))).number).toBe('52');
		expect((await weekOf(new Date(2024, 8, 10))).number).toBe('01');
	});

	it('should handle dates at week boundaries [rdp-723]', async () => {
		expect((await weekOf(new Date(2023, 8, 17))).number).toBe('01');
		expect((await weekOf(new Date(2023, 8, 18))).number).toBe('02');
	});

	it('should handle dates in middle of year [rdp-724]', async () => {
		expect((await weekOf(new Date(2024, 1, 23))).number).toBe('24');
	});
});

describe('startOfWeek', () => {
	it('should return Monday when given a Monday [rdp-750]', async () => {
		expect((await weekOf(new Date(2024, 2, 18))).firstDay).toBe('Today, Monday, Megabit 9, 2016');
	});

	it('should return previous Monday when given a Wednesday [rdp-751]', async () => {
		expect((await weekOf(new Date(2024, 2, 20))).firstDay).toBe('Monday, Megabit 9, 2016');
	});

	it('should return previous Monday when given a Sunday [rdp-752]', async () => {
		expect((await weekOf(new Date(2024, 2, 24))).firstDay).toBe('Monday, Megabit 9, 2016');
	});

	it('should handle month boundaries correctly [rdp-753]', async () => {
		expect((await weekOf(new Date(2024, 2, 2))).firstDay).toBe('Monday, Yekatit 18, 2016');
		expect((await weekOf(new Date(2024, 2, 10))).firstDay).toBe('Monday, Yekatit 25, 2016');
	});

	it('should handle year boundaries correctly [rdp-754]', async () => {
		expect((await weekOf(new Date(2024, 0, 3))).firstDay).toBe('Monday, Tahsas 22, 2016');
		expect((await weekOf(new Date(2024, 8, 11))).firstDay).toBe('Monday, Pagumen 4, 2016');
	});
});
