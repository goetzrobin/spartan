import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { BrnNativeDateAdapter, BrnZonedDateAdapter } from '@spartan-ng/brain/date-time';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePickerImports } from '../index';
import { editFormat, field, parse } from './brn-date-picker-host.test';
import { brnSameWallDay, brnSameWallTime } from './brn-date-picker-wall';

const EAST = 'Pacific/Kiritimati';
const WEST = 'Pacific/Pago_Pago';
const dayIn = (zone: string, day: Date): string =>
	new Intl.DateTimeFormat('en-CA', { timeZone: zone, dateStyle: 'short' }).format(day);

async function picker(zone: string | undefined, calendar = '', attributes = '', properties: object = {}) {
	const timeZone = signal(zone);
	const view = await render(
		`<form>
			<div brnDatePicker name="day" [timeZone]="timeZone()" [editFormat]="editFormat" [displayFormat]="editFormat" [parse]="parse" ${attributes}>
				<input brnDatePickerInput aria-label="Date" />
				<button brnDatePickerTrigger data-testid="trigger">Open</button>
				<brn-date-picker-inputs />
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
					<div brnCalendarRoot brnDatePickerCalendar [defaultFocusedDate]="start" ${calendar}>
						<table brnCalendarGrid #grid="brnCalendarGrid" aria-label="month">
							<tbody>
								@for (week of grid.weeks(); track $index) {
									<tr>
										@for (day of week; track day.getTime()) {
											<td [brnCalendarCell]="day">
												<button [brnCalendarDay]="day" [attr.aria-label]="label(day)"></button>
											</td>
										}
									</tr>
								}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</form>`,
		{
			imports: [...BrnDatePickerImports, ...BrnCalendarImports, ...BrnPopoverImports],
			componentProperties: {
				timeZone,
				editFormat,
				parse,
				...properties,
				start: new Date(Date.UTC(2025, 5, 15, 12)),
				label: (day: Date) => dayIn(timeZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone, day),
			},
		},
	);
	await view.fixture.whenStable();
	return { timeZone, fixture: view.fixture as ComponentFixture<unknown> };
}

const submitted = (): FormDataEntryValue | null => {
	const form = document.querySelector('form');
	return form === null ? null : new FormData(form).get('day');
};

const allSubmitted = (): readonly FormDataEntryValue[] => {
	const form = document.querySelector('form');
	return form === null ? [] : new FormData(form).getAll('day');
};

async function opened(): Promise<void> {
	await userEvent.click(screen.getByTestId('trigger'));
	await screen.findByTestId('popup');
}

describe('a date picker in another time zone', () => {
	it.each([EAST, WEST])('shows and submits the day that was picked (%s)', async (zone) => {
		await picker(zone);
		await opened();
		await userEvent.click(screen.getByRole('button', { name: '2025-06-18' }));
		await vi.waitFor(() => expect(submitted()).toBe('2025-06-18'));
		expect(field()).toHaveValue('18/06/2025');
		expect(screen.getByRole('button', { name: '2025-06-18' })).toHaveAttribute('data-selected');
	});

	it.each([EAST, WEST])('submits the day that was typed, and the calendar selects it (%s)', async (zone) => {
		await picker(zone);
		field().focus();
		await userEvent.fill(field(), '18/06/2025');
		field().blur();
		await vi.waitFor(() => expect(submitted()).toBe('2025-06-18'));
		await opened();
		expect(screen.getByRole('button', { name: '2025-06-18' })).toHaveAttribute('data-selected');
		expect(document.querySelectorAll('button[data-selected]')).toHaveLength(1);
	});

	it.each([EAST, WEST])('shows and submits each of several days, picked or typed (%s)', async (zone) => {
		await picker(zone, '', 'mode="multiple"');
		await opened();
		for (const day of ['2025-06-18', '2025-06-20']) await userEvent.click(screen.getByRole('button', { name: day }));
		await vi.waitFor(() => expect(allSubmitted()).toEqual(['2025-06-18', '2025-06-20']));
		expect(field()).toHaveValue('18/06/2025, 20/06/2025');
		await userEvent.fill(field(), '19/06/2025, 21/06/2025');
		field().blur();
		await vi.waitFor(() => expect(allSubmitted()).toEqual(['2025-06-19', '2025-06-21']));
	});

	it.each([EAST, WEST])('shows and submits both ends of a range, picked or typed (%s)', async (zone) => {
		await picker(zone, '', 'mode="range"');
		await opened();
		for (const day of ['2025-06-18', '2025-06-20']) await userEvent.click(screen.getByRole('button', { name: day }));
		await vi.waitFor(() => expect(allSubmitted()).toEqual(['2025-06-18', '2025-06-20']));
		expect(field()).toHaveValue('18/06/2025 - 20/06/2025');
		await userEvent.fill(field(), '19/06/2025 - 21/06/2025');
		field().blur();
		await vi.waitFor(() => expect(allSubmitted()).toEqual(['2025-06-19', '2025-06-21']));
	});

	it('keeps the focused day of an open calendar when the time zone changes', async () => {
		const { timeZone, fixture } = await picker(EAST);
		await opened();
		await vi.waitFor(() => expect(document.activeElement).toHaveAttribute('data-brn-calendar-day'));
		await userEvent.keyboard('{ArrowRight}');
		await vi.waitFor(() => expect(document.activeElement).toHaveAttribute('aria-label', '2025-06-17'));
		timeZone.set(WEST);
		await fixture.whenStable();
		await vi.waitFor(() =>
			expect(document.querySelector('[data-brn-calendar-day][tabindex="0"]')).toHaveAttribute(
				'aria-label',
				'2025-06-17',
			),
		);
	});

	it('keeps min, max and closed days in its time zone', async () => {
		const limits = '[min]="min" [max]="max" [dateDisabled]="closed"';
		await picker(EAST, '', limits, {
			min: new BrnZonedDateAdapter(EAST).create({ year: 2025, month: 5, day: 5 }),
			max: new BrnZonedDateAdapter(EAST).create({ year: 2025, month: 5, day: 25 }),
			closed: (day: Date) => dayIn(EAST, day) === '2025-06-18',
		});
		await opened();
		const open = [...document.querySelectorAll<HTMLButtonElement>('[data-brn-calendar-day]')]
			.filter((day) => !day.disabled)
			.map((day) => day.getAttribute('aria-label'));
		expect([open.at(0), open.at(-1), open.length, open.includes('2025-06-18')]).toEqual([
			'2025-06-05',
			'2025-06-25',
			20,
			false,
		]);
	});

	it.each([
		['into a zone', undefined, WEST],
		['from one zone to another', EAST, WEST],
		['out of a zone', WEST, undefined],
	])('reads the same instant again when the time zone changes: %s', async (_name, from, to) => {
		const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
		const value = new Date(Date.UTC(2025, 5, 18, 10, 30));
		const { timeZone, fixture } = await picker(from, '', '[value]="value"', { value });
		expect(submitted()).toBe(dayIn(from ?? here, value));
		timeZone.set(to);
		await fixture.whenStable();
		const [year, month, day] = dayIn(to ?? here, value).split('-');
		await vi.waitFor(() => expect(submitted()).toBe(`${year}-${month}-${day}`));
		expect(field()).toHaveValue(`${day}/${month}/${year}`);
	});

	it.each([EAST, WEST])('refuses a typed day outside min and max in its zone (%s)', async (zone) => {
		const adapter = new BrnZonedDateAdapter(zone);
		await picker(zone, '', '[min]="min" [max]="max"', {
			min: adapter.create({ year: 2025, month: 5, day: 5 }),
			max: adapter.create({ year: 2025, month: 5, day: 25 }),
		});
		for (const [text, day] of [
			['04/06/2025', ''],
			['05/06/2025', '2025-06-05'],
			['26/06/2025', ''],
			['25/06/2025', '2025-06-25'],
		] as const) {
			await userEvent.click(field());
			await userEvent.fill(field(), text);
			field().blur();
			await vi.waitFor(() => expect(field().hasAttribute('data-rejected')).toBe(day === ''));
			await vi.waitFor(() => expect(submitted()).toBe(day));
		}
	});

	it('refuses a typed day that its zone left out', async () => {
		await picker('Pacific/Apia');
		await userEvent.click(field());
		await userEvent.fill(field(), '30/12/2011');
		field().blur();
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-rejected'));
		expect(field()).toHaveValue('30/12/2011');
		expect(submitted()).toBe('');
	});

	it('shows an invalid date of the parent as the format does, and submits nothing', async () => {
		await picker(EAST, '', '[value]="value"', { value: new Date(Number.NaN) });
		expect(field()).toHaveValue('NaN/NaN/NaN');
		expect(submitted()).toBe('');
	});

	it('is an error on the calendar, which says where the time zone belongs', async () => {
		const errors: string[] = [];
		const caught = (event: ErrorEvent): void => {
			errors.push(event.message);
			event.preventDefault();
			event.stopImmediatePropagation();
		};
		window.addEventListener('error', caught, { capture: true });
		try {
			await expect(
				(async () => {
					const { fixture } = await picker(undefined, `timeZone="${EAST}"`);
					screen.getByTestId('trigger').click();
					fixture.detectChanges();
				})(),
			).rejects.toThrow(
				/could show and submit another day than the calendar\. Fix: set `timeZone` on the date picker, not on its calendar/,
			);
		} finally {
			window.removeEventListener('error', caught, { capture: true });
		}
	});
});

describe('the same day and time in the adapter of another time zone', () => {
	const cairo = new BrnZonedDateAdapter('Africa/Cairo');
	const london = new BrnZonedDateAdapter('Europe/London');
	const iso = (date: Date): string => date.toISOString();

	it('is the start of the day when the day began later than midnight in the first one', () => {
		const typed = cairo.startOfDay(cairo.create({ year: 2025, month: 3, day: 25, hour: 12 }));
		expect(cairo.getHours(typed)).toBe(1);
		expect(iso(brnSameWallDay(cairo, london, typed))).toBe('2025-04-24T23:00:00.000Z');
	});

	it('limit: takes a typed 01:00 for the start of the day when the first one skips midnight that day', () => {
		const typed = cairo.create({ year: 2025, month: 3, day: 25, hour: 1, minute: 0, second: 0, millisecond: 0 });
		expect(iso(typed)).toBe(iso(cairo.startOfDay(typed)));
		expect(london.getHours(brnSameWallDay(cairo, london, typed))).toBe(0);
		const nextDay = cairo.add(typed, { days: 1 });
		expect(london.getHours(brnSameWallDay(cairo, london, nextDay))).toBe(1);
	});

	it('keeps a time of the day', () => {
		const typed = cairo.create({ year: 2025, month: 5, day: 18, hour: 14, minute: 30, second: 0, millisecond: 0 });
		expect(iso(brnSameWallDay(cairo, london, typed))).toBe('2025-06-18T13:30:00.000Z');
		expect(iso(brnSameWallTime(london, cairo, new Date('2025-06-18T13:30:00Z')))).toBe('2025-06-18T11:30:00.000Z');
	});

	it('is an error that names provideDateAdapterInZone when the two count other years', () => {
		const native = new BrnNativeDateAdapter();
		const buddhist = Object.assign(Object.create(native), { getYear: (date: Date) => native.getYear(date) + 543 });
		expect(() => brnSameWallTime(buddhist, london, new Date(Date.UTC(2025, 5, 18)))).toThrow(
			/count different years \(2568 and 2025\)\. The picked day would become.*Fix: .*`provideDateAdapterInZone`/,
		);
	});
});
