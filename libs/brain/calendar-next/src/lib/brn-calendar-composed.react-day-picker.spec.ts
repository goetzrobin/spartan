import { ChangeDetectionStrategy, Component, type Provider, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
	type BrnDateAdapter,
	BrnDateAdapterToken,
	BrnJalaliDateAdapter,
	BrnNativeDateAdapter,
	type JalaliDate,
	provideDateAdapter,
} from '@spartan-ng/brain/date-time';
import { screen } from '@testing-library/angular';
import { BrnCalendarImports, BrnCalendarRoot } from '../index';
import { settle, text } from './brn-calendar-host.test';

type Day = Date | JalaliDate;

const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const TWO_LETTERS = 2;

@Component({
	selector: 'brn-test-composed-calendar',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			#calendar="brnCalendarRoot"
			[today]="today()"
			[defaultFocusedDate]="shown()"
			[weekStartsOn]="weekStartsOn()"
		>
			<button brnCalendarPreviousMonth>previous</button>
			<h2 brnCalendarLabel>{{ caption()(calendar.months()[0]) }}</h2>
			<button brnCalendarNextMonth>next</button>
			<table brnCalendarGrid #grid="brnCalendarGrid">
				<thead>
					<tr aria-hidden="true">
						@for (weekday of grid.weekdays(); track $index) {
							<th brnCalendarWeekday [attr.abbr]="weekdayName(weekday)">{{ weekdayShort(weekday) }}</th>
						}
					</tr>
				</thead>
				<tbody>
					@for (week of grid.weeks(); track $index) {
						<tr>
							@for (day of week; track $index) {
								<td
									[brnCalendarCell]="day"
									[style.font-weight]="marked()(day) ? 900 : null"
									[style.color]="marked()(day) ? 'lightgreen' : null"
								>
									<button [brnCalendarDay]="day" [attr.aria-label]="calendar.key(day)">{{ dayNumber(day) }}</button>
								</td>
							}
						</tr>
					}
				</tbody>
			</table>
		</div>
	`,
})
class BrnTestComposedCalendar {
	public readonly today = signal<Day | undefined>(undefined);
	public readonly shown = signal<Day | undefined>(undefined);
	public readonly weekStartsOn = signal<number | undefined>(undefined);
	public readonly caption = signal<(month: Day) => string>(() => '');
	public readonly marked = signal<(day: Day) => boolean>(() => false);

	protected weekdayName(day: Day): string {
		return WEEKDAY.format(day.valueOf());
	}

	protected weekdayShort(day: Day): string {
		return this.weekdayName(day).slice(0, TWO_LETTERS);
	}

	protected dayNumber(day: Day): number {
		return day instanceof Date ? day.getDate() : day.day;
	}
}

async function composed(configure: (host: BrnTestComposedCalendar) => void, providers: Provider[] = []) {
	TestBed.configureTestingModule({ providers });
	const fixture = TestBed.createComponent(BrnTestComposedCalendar);
	configure(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

const sameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();

describe('a calendar composed from the brain parts (react-day-picker examples)', () => {
	describe('Formatters', () => {
		const seasonEmoji = ['⛄️', '🌸', '🌻', '🍂'];
		const formatCaption = (month: Day): string => {
			const date = new Date(month.valueOf());
			const season = seasonEmoji[Math.floor(date.getMonth() / 3)] ?? '';
			return `${season} ${new Intl.DateTimeFormat('en-US', { month: 'long' }).format(date)}`;
		};

		it('should display the autumn emoji [rdp-487]', async () => {
			await composed((host) => {
				host.today.set(new Date(2021, 10, 25));
				host.caption.set(formatCaption);
			});
			expect(screen.getByText('🍂 November')).toBeInTheDocument();
			expect(screen.getByRole('grid')).toHaveAccessibleName('🍂 November');
		});
	});

	describe('DayPicker', () => {
		const february = (host: BrnTestComposedCalendar): void => {
			host.today.set(new Date(2024, 1, 4));
			host.caption.set((month) =>
				new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(month.valueOf()),
			);
		};

		it('extends the default locale [rdp-40]', async () => {
			await composed((host) => {
				host.shown.set(new Date(2024, 0));
				host.caption.set((month) => `bar ${new Date(month.valueOf()).getFullYear()}`);
			});
			expect(screen.getByRole('grid', { name: 'bar 2024' })).toBeInTheDocument();
		});

		it('render the "previous" button before the month caption [rdp-54]', async () => {
			await composed(february);
			expect(text(screen.getByRole('button', { name: 'previous' }).nextElementSibling)).toBe('February 2024');
		});

		it('render the "next" button before the month caption [rdp-55]', async () => {
			await composed(february);
			expect(text(screen.getByRole('button', { name: 'next' }).previousElementSibling)).toBe('February 2024');
		});
	});

	describe('ModifiersStyle', () => {
		const days = [new Date(2021, 5, 23), new Date(2021, 5, 24)];

		it.each(days)('The day %s should have the proper inline style [rdp-562]', async (day) => {
			await composed((host) => {
				host.today.set(new Date(2021, 10, 25));
				host.shown.set(days[0]);
				host.marked.set((date) => date instanceof Date && days.some((available) => sameDay(available, date)));
			});
			const cells = screen.getAllByRole('gridcell').filter((cell) => cell.style.fontWeight === '900');
			expect(cells.map(text)).toEqual(['23', '24']);
			const cell = cells.find((entry) => text(entry) === String(day.getDate()));
			expect(cell?.style.color).toBe('lightgreen');
			expect(cell === undefined ? '' : getComputedStyle(cell).color).toBe('rgb(144, 238, 144)');
		});
	});
});

describe('a calendar with a provided date adapter (react-day-picker DateLib overrides)', () => {
	const today = new Date(2024, 0, 15);
	const asked: string[] = [];

	const native = new BrnNativeDateAdapter();
	const overriding: BrnDateAdapter<Date> = {
		create: (units) => native.create(units),
		set: (date, values) => native.set(date, values),
		add: (date, duration) => native.add(date, duration),
		subtract: (date, duration) => native.subtract(date, duration),
		compare: (a, b) => native.compare(a, b),
		isEqual: (a, b) => native.isEqual(a, b),
		isBefore: (a, b) => native.isBefore(a, b),
		isAfter: (a, b) => native.isAfter(a, b),
		isSameDay: (a, b) => native.isSameDay(a, b),
		isSameMonth: (a, b) => native.isSameMonth(a, b),
		isSameYear: (a, b) => native.isSameYear(a, b),
		getYear: (date) => native.getYear(date),
		getMonth: (date) => native.getMonth(date),
		monthsInYear: (date) => native.monthsInYear(date),
		getIsoDay: (date) => native.getIsoDay(date),
		supportedDates: () => null,
		getDate: (date) => native.getDate(date),
		getDay: (date) => native.getDay(date),
		getHours: (date) => native.getHours(date),
		getMinutes: (date) => native.getMinutes(date),
		getSeconds: (date) => native.getSeconds(date),
		getMilliseconds: (date) => native.getMilliseconds(date),
		getTime: (date) => native.getTime(date),
		startOfMonth: (date) => native.startOfMonth(date),
		endOfMonth: (date) => native.endOfMonth(date),
		startOfDay: (date) => native.startOfDay(date),
		endOfDay: (date) => native.endOfDay(date),
		now: () => {
			asked.push('now');
			return today;
		},
	};

	it('returns Date instances supplied by date-producing overrides [rdp-65]', async () => {
		asked.length = 0;
		const fixture = await composed(
			(host) =>
				host.caption.set((month) =>
					new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(month.valueOf()),
				),
			[{ provide: BrnDateAdapterToken, useValue: overriding }],
		);
		expect(asked).toEqual(['now']);
		expect(screen.getByRole('grid')).toHaveAccessibleName('January 2024');
		expect(text(document.querySelector('[role="gridcell"][data-today]'))).toBe('15');
		expect(fixture.debugElement.children[0]?.injector.get(BrnCalendarRoot).context().today).toBe(today);
	});
});

describe('a calendar with the Jalali date adapter (react-day-picker Persian examples)', () => {
	const jalali = new BrnJalaliDateAdapter();
	const providers = [provideDateAdapter(BrnJalaliDateAdapter)];
	const captionOf =
		(locale: string) =>
		(month: Day): string => {
			const parts = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).formatToParts(month.valueOf());
			const part = (type: string): string => parts.find((entry) => entry.type === type)?.value ?? '';
			return `${part('month')} ${part('year')}`;
		};
	const saturday = 6;

	const dey = (host: BrnTestComposedCalendar): void => {
		host.today.set(jalali.create({ year: 1403, month: 9, day: 2 }));
		host.weekStartsOn.set(saturday);
		host.caption.set(captionOf('fa-IR-u-ca-persian'));
	};
	const farvardin = (host: BrnTestComposedCalendar): void => {
		host.today.set(jalali.create({ year: 1404, month: 0, day: 2 }));
		host.weekStartsOn.set(saturday);
		host.caption.set(captionOf('en-US-u-ca-persian'));
	};

	it('should render دی 1403 [rdp-591]', async () => {
		await composed(dey, providers);
		expect(screen.getByRole('grid', { name: 'دی ۱۴۰۳' })).toBeInTheDocument();
		expect(new Date(2024, 11, 22).getTime()).toBe(jalali.create({ year: 1403, month: 9, day: 2 }).valueOf());
	});

	it('should render Farvardin 1404 [rdp-592]', async () => {
		await composed(farvardin, providers);
		expect(screen.getByRole('grid', { name: 'Farvardin 1404' })).toBeInTheDocument();
	});

	it('should render 6 rows [rdp-593]', async () => {
		await composed(farvardin, providers);
		expect(screen.getAllByRole('row')).toHaveLength(6);
		expect(screen.getAllByRole('gridcell').filter((cell) => !cell.hasAttribute('data-outside'))).toHaveLength(31);
	});

	it('should render English short weekday labels [rdp-594]', async () => {
		await composed(farvardin, providers);
		const headers = Array.from(document.querySelectorAll('th'));
		expect(headers.map(text)).toEqual(['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr']);
		expect(text(document.querySelector('th[abbr="Thursday"]'))).toBe('Th');
	});

	it('should render دی 1403 [rdp-595]', async () => {
		await composed((host) => {
			dey(host);
			host.shown.set(jalali.create({ year: 1403, month: 9, day: 30 }));
		}, providers);
		expect(screen.getByRole('grid', { name: 'دی ۱۴۰۳' })).toBeInTheDocument();
		expect(text(document.querySelector('[role="gridcell"][data-today]'))).toBe('2');
	});
});
