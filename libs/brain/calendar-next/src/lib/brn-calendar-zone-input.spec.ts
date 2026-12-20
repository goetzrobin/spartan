import type { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnZonedDateAdapter } from '@spartan-ng/brain/date-time';
import { dayButton, renderCalendar } from './brn-calendar-host.test';
import { BrnCalendarRoot } from './brn-calendar-root';

function rootOf(fixture: ComponentFixture<unknown>): BrnCalendarRoot<Date> {
	return fixture.debugElement.query(By.directive(BrnCalendarRoot)).injector.get<BrnCalendarRoot<Date>>(BrnCalendarRoot);
}

function shownMonth(fixture: ComponentFixture<unknown>): number {
	const root = rootOf(fixture);
	return root.dates().getMonth(root.place().month);
}

function focusedDay(fixture: ComponentFixture<unknown>): number {
	const root = rootOf(fixture);
	return root.dates().getDate(root.place().focused);
}

const midnight = (timeZone: string, month: number, day: number): Date =>
	new BrnZonedDateAdapter(timeZone).create({ year: 2026, month, day, hour: 0, minute: 0, second: 0, millisecond: 0 });

describe('BrnCalendarRoot timeZone input', () => {
	it('converts the days to the new zone before it places a month that changes with it', async () => {
		const { fixture, host, update } = await renderCalendar((h) => {
			h.timeZone.set('America/New_York');
			h.month.set(midnight('America/New_York', 7, 1));
			h.defaultFocusedDate.set(midnight('America/New_York', 7, 15));
		});
		dayButton(15).focus();
		await update();
		expect(shownMonth(fixture)).toBe(7);
		host.month.set(midnight('Asia/Tokyo', 8, 1));
		host.timeZone.set('Asia/Tokyo');
		await update();
		expect(shownMonth(fixture)).toBe(8);
		expect(focusedDay(fixture)).toBe(15);
	});

	it('keeps the focused day when only the zone changes', async () => {
		const { fixture, host, update } = await renderCalendar((h) => {
			h.timeZone.set('America/New_York');
			h.defaultFocusedDate.set(midnight('America/New_York', 7, 15));
		});
		dayButton(15).focus();
		await update();
		host.timeZone.set('Pacific/Kiritimati');
		await update();
		expect(focusedDay(fixture)).toBe(15);
		expect(host.focusChanges.at(-1)?.toISOString()).toBe(midnight('Pacific/Kiritimati', 7, 15).toISOString());
	});
});
