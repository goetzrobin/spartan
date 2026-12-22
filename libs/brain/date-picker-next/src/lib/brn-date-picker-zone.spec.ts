import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePickerImports } from '../index';
import { editFormat, field, parse } from './brn-date-picker-host.test';

const EAST = 'Pacific/Kiritimati';
const WEST = 'Pacific/Pago_Pago';
const dayIn = (zone: string, day: Date): string =>
	new Intl.DateTimeFormat('en-CA', { timeZone: zone, dateStyle: 'short' }).format(day);

async function picker(zone: string | undefined, calendar = '') {
	const timeZone = signal(zone);
	const view = await render(
		`<form>
			<div brnDatePicker name="day" [timeZone]="timeZone()" [editFormat]="editFormat" [displayFormat]="editFormat" [parse]="parse">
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
			).rejects.toThrow(/Fix: set timeZone on the date picker, not on its calendar/);
		} finally {
			window.removeEventListener('error', caught, { capture: true });
		}
	});
});
