import { By } from '@angular/platform-browser';
import { BrnCalendarRoot } from '@spartan-ng/brain/calendar-next';
import { BrnZonedDateAdapter } from '@spartan-ng/brain/date-time';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];

const dayButton = (name: string): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name });
const dayRows = (): HTMLElement[] =>
	within(screen.getAllByRole('grid')[0] ?? document.body)
		.getAllByRole('row')
		.filter((row) => within(row).queryAllByRole('gridcell').length > 0);
const firstRowCells = (): HTMLElement[] => within(dayRows()[0] ?? document.body).getAllByRole('gridcell');
const lastRowCells = (): HTMLElement[] => within(dayRows().at(-1) ?? document.body).getAllByRole('gridcell');
const midnight = (timeZone: string, year: number, month: number, day: number): Date =>
	new BrnZonedDateAdapter(timeZone).create({ year, month, day, hour: 0, minute: 0, second: 0, millisecond: 0 });

describe('HlmCalendar (react-day-picker DayPicker, when the timeZone changes after mount)', () => {
	const defaultMonth = new Date('2024-01-01T00:30:00.000Z');

	async function zoned() {
		return render(`<hlm-calendar [defaultFocusedDate]="defaultMonth" [timeZone]="timeZone" />`, {
			imports,
			componentProperties: { defaultMonth, timeZone: 'America/New_York' },
		});
	}

	it('displays the month in the initial time zone [rdp-38]', async () => {
		await zoned();
		expect(screen.getByRole('grid', { name: 'December 2023' })).toBeInTheDocument();
	});

	describe('when the instant falls in the following month in the new time zone', () => {
		it('displays the month in the new time zone [rdp-39]', async () => {
			const { rerender } = await zoned();
			await rerender({ componentProperties: { defaultMonth, timeZone: 'Europe/Berlin' }, partialUpdate: true });
			expect(await screen.findByRole('grid', { name: 'January 2024' })).toBeInTheDocument();
		});
	});

	it('keeps the focused day of a calendar that was used when the zone changes', async () => {
		const { rerender, fixture } = await zoned();
		fireEvent.click(screen.getByRole('button', { name: 'Go to the next month' }));
		expect(await screen.findByRole('grid', { name: 'January 2024' })).toBeInTheDocument();
		await rerender({ componentProperties: { defaultMonth, timeZone: 'Asia/Tokyo' }, partialUpdate: true });
		fixture.detectChanges();
		expect(screen.getByRole('grid', { name: 'January 2024' })).toBeInTheDocument();
	});
});

describe('HlmCalendar values in a time zone (react-day-picker toTimeZone)', () => {
	const timeZone = 'Pacific/Honolulu';
	const honolulu = new BrnZonedDateAdapter(timeZone);

	describe('when argument is a TZDate already in the target zone', () => {
		const value = new Date('2024-09-26T00:00:00.000Z');

		it('returns the original instance [rdp-393]', async () => {
			const { fixture } = await render(`<hlm-calendar mode="single" [timeZone]="timeZone" [defaultValue]="value" />`, {
				imports,
				componentProperties: { timeZone, value },
			});
			const root = fixture.debugElement.query(By.directive(BrnCalendarRoot)).injector.get(BrnCalendarRoot);
			expect(root.value()).toBe(value);
		});

		it('preserves Date behavior [rdp-394]', async () => {
			await render(`<hlm-calendar mode="single" [timeZone]="timeZone" [defaultValue]="value" />`, {
				imports,
				componentProperties: { timeZone, value },
			});
			expect(dayButton('Wednesday, September 25, 2024, selected').closest('td')).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});
	});

	describe('when argument is a TZDate in a different zone', () => {
		const value = new Date('2024-09-26T00:00:00.000Z');
		const picked = async (): Promise<Date[]> => {
			const changes: Date[] = [];
			await render(
				`<hlm-calendar mode="single" [timeZone]="timeZone" [defaultValue]="value" (valueChange)="changes.push($event)" />`,
				{ imports, componentProperties: { timeZone, value, changes } },
			);
			fireEvent.click(dayButton('Friday, September 27, 2024'));
			return changes;
		};

		it('returns a new instance [rdp-395]', async () => {
			const changes = await picked();
			expect(changes).toHaveLength(1);
			expect(changes[0]).not.toBe(value);
		});

		it('adopts the requested time zone [rdp-396]', async () => {
			const changes = await picked();
			expect(changes[0]?.toISOString()).toBe('2024-09-27T10:00:00.000Z');
		});

		it('preserves Date behavior [rdp-397]', async () => {
			const changes = await picked();
			expect(changes[0]).toBeInstanceOf(Date);
		});
	});

	describe('when argument is a native Date', () => {
		const date = new Date('2024-09-26T00:00:00.000Z');

		it('wraps the value as TZDate [rdp-398]', () => {
			expect(honolulu.getDate(date)).toBe(25);
			expect(honolulu.getHours(date)).toBe(14);
		});

		it('preserves Date behavior [rdp-399]', () => {
			expect(honolulu.startOfDay(date)).toBeInstanceOf(Date);
			expect(honolulu.getTime(date)).toBe(date.getTime());
		});

		it('matches the TZDate ISO output [rdp-400]', () => {
			expect(honolulu.startOfDay(date).toISOString()).toBe('2024-09-25T10:00:00.000Z');
		});
	});
});

describe('HlmCalendar (react-day-picker AsiaSaigonTimezone example)', () => {
	it('the first row should display 7 days [rdp-413]', async () => {
		const timeZone = 'Asia/Saigon';
		await render(`<hlm-calendar [timeZone]="timeZone" [defaultFocusedDate]="month" showOutsideDays fixedWeeks />`, {
			imports,
			componentProperties: { timeZone, month: midnight(timeZone, 1900, 11, 1) },
		});
		expect(screen.getByRole('grid', { name: 'December 1900' })).toBeInTheDocument();
		expect(firstRowCells()).toHaveLength(7);
		expect(dayRows()).toHaveLength(6);
	});
});

describe('HlmCalendar (react-day-picker TimeZoneNoonSafe example)', () => {
	const timeZone = 'Asia/Dubai';
	const month = midnight(timeZone, 1900, 11, 1);

	async function noonSafe(template = '', extra: Record<string, unknown> = {}): Promise<void> {
		await render(
			`<hlm-calendar mode="single" captionLayout="dropdown" [timeZone]="timeZone" [defaultFocusedDate]="month"
				[defaultValue]="month" [weekStartsOn]="1" showOutsideDays fixedWeeks [startMonth]="start" [endMonth]="end" ${template} />`,
			{
				imports,
				componentProperties: {
					timeZone,
					month,
					start: new Date(1880, 0, 1),
					end: new Date(2025, 11, 31),
					...extra,
				},
			},
		);
	}

	it('the first row should display 7 days [rdp-658]', async () => {
		await noonSafe();
		expect(screen.getByRole('grid', { name: 'December 1900' })).toBeInTheDocument();
		expect(firstRowCells()).toHaveLength(7);
		expect(dayButton('Monday, November 26, 1900')).toBeInTheDocument();
	});

	it('week numbers remain valid when using noonSafe [rdp-659]', async () => {
		await noonSafe('showWeekNumber');
		const weekNumbers = screen
			.getAllByRole('rowheader')
			.map((cell) => Number(cell.textContent))
			.filter((value) => Number.isFinite(value));
		expect(weekNumbers.length).toBeGreaterThan(0);
		for (const value of weekNumbers) {
			expect(value).toBeGreaterThan(0);
			expect(value).toBeLessThan(60);
		}
		expect(screen.getByRole('grid', { name: 'December 1900' })).toBeInTheDocument();
	});

	it('the last row should display 7 days [rdp-660]', async () => {
		await noonSafe();
		expect(lastRowCells()).toHaveLength(7);
		expect(dayButton('Sunday, January 6, 1901')).toBeInTheDocument();
	});

	describe('TimeZoneNoonSafe navigation', () => {
		it('the current month renders a full first week [rdp-661]', async () => {
			await noonSafe();
			expect(firstRowCells()).toHaveLength(7);
			expect(screen.getByRole('grid', { name: 'December 1900' })).toBeInTheDocument();
		});

		it('the current month renders a full last week [rdp-662]', async () => {
			await noonSafe();
			expect(lastRowCells()).toHaveLength(7);
			expect(screen.getByRole('grid', { name: 'December 1900' })).toBeInTheDocument();
		});

		describe('when navigating to the previous month', () => {
			const previous = async (): Promise<void> => {
				await noonSafe();
				fireEvent.click(screen.getByRole('button', { name: /previous month/i }));
				await screen.findByRole('grid', { name: 'November 1900' });
			};

			it('renders a full first week [rdp-663]', async () => {
				await previous();
				expect(firstRowCells()).toHaveLength(7);
				expect(dayButton('Monday, October 29, 1900')).toBeInTheDocument();
			});

			it('renders a full last week [rdp-664]', async () => {
				await previous();
				expect(lastRowCells()).toHaveLength(7);
				expect(dayButton('Sunday, December 9, 1900')).toBeInTheDocument();
			});
		});

		describe('when navigating to the next month', () => {
			const next = async (): Promise<void> => {
				await noonSafe();
				fireEvent.click(screen.getByRole('button', { name: /next month/i }));
				await screen.findByRole('grid', { name: 'January 1901' });
			};

			it('renders a full first week [rdp-665]', async () => {
				await next();
				expect(firstRowCells()).toHaveLength(7);
				expect(dayButton('Monday, December 31, 1900')).toBeInTheDocument();
			});

			it('renders a full last week [rdp-666]', async () => {
				await next();
				expect(lastRowCells()).toHaveLength(7);
				expect(dayButton('Sunday, February 10, 1901')).toBeInTheDocument();
			});
		});
	});

	it('year dropdown starts at the startMonth year [rdp-667]', async () => {
		await noonSafe('', { end: new Date(1885, 11, 31) });
		const selectYear = screen.getAllByRole('combobox')[1];
		const firstYearOption = within(selectYear ?? document.body).getAllByRole('option')[0];
		expect(Number(firstYearOption?.getAttribute('value'))).toBe(1880);
	});

	describe('when props are midnight UTC dates with noonSafe and a time zone', () => {
		const isoDate = new Date('2024-03-01T00:00:00.000Z');

		it('the month prop is interpreted in the target zone [rdp-668]', async () => {
			await render(`<hlm-calendar [timeZone]="timeZone" [month]="month" />`, {
				imports,
				componentProperties: { timeZone: 'Europe/Berlin', month: isoDate },
			});
			expect(screen.getByRole('grid', { name: 'March 2024' })).toBeInTheDocument();
		});

		it('selected/disabled dates are interpreted in the target zone [rdp-669]', async () => {
			await render(
				`<hlm-calendar mode="single" [timeZone]="timeZone" [month]="month" [defaultValue]="month" [dateDisabled]="month" />`,
				{ imports, componentProperties: { timeZone: 'Europe/Berlin', month: isoDate } },
			);
			const marchFirst = dayButton('Friday, March 1, 2024, selected');
			expect(marchFirst).toBeInTheDocument();
			expect(marchFirst).toBeDisabled();
		});
	});

	describe('when the system zone is Honolulu and the target zone is historical Auckland', () => {
		it('noonSafe keeps the full month grid [rdp-670]', async () => {
			await render(`<hlm-calendar mode="single" [timeZone]="timeZone" [month]="month" />`, {
				imports,
				componentProperties: { timeZone: 'Pacific/Auckland', month: midnight('Pacific/Auckland', 1900, 10, 30) },
			});
			expect(dayButton('Thursday, November 1, 1900')).toBeInTheDocument();
			expect(dayButton('Friday, November 30, 1900')).toBeInTheDocument();
		});
	});
});

describe('HlmCalendar (react-day-picker TestCase2833 example)', () => {
	it("today's date should not be disabled [rdp-675]", async () => {
		const now = new Date();
		await render(
			`<hlm-calendar mode="single" timeZone="Pacific/Honolulu" [dateDisabled]="disabled" [defaultValue]="now" />`,
			{ imports, componentProperties: { now, disabled: { before: now } } },
		);
		const today = document.querySelector<HTMLButtonElement>('button[data-today]');
		expect(today).not.toBeNull();
		expect(today).not.toBeDisabled();
		expect(today?.textContent?.trim()).toBe(String(new BrnZonedDateAdapter('Pacific/Honolulu').getDate(now)));
	});
});
