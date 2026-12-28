import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnZonedDateAdapter } from '@spartan-ng/brain/date-time';
import { at, press, settle } from './brn-calendar-host.test';
import type { SettledHost } from './brn-calendar-settled-host.test';
import { shownDay, shownSettledHost } from './brn-calendar-settled-host.test';

describe('what a calendar tells after a pick', () => {
	const errors: string[] = [];
	const caught = (event: ErrorEvent): void => {
		errors.push(event.message);
		event.preventDefault();
		event.stopImmediatePropagation();
	};

	beforeEach(() => {
		errors.length = 0;
		window.addEventListener('error', caught, { capture: true });
	});
	afterEach(() => {
		vi.restoreAllMocks();
		window.removeEventListener('error', caught, { capture: true });
	});

	it.each([
		['a press', (button: HTMLButtonElement) => button.click()],
		[
			'Enter',
			(button: HTMLButtonElement) => {
				button.focus();
				press(button, 'Enter');
			},
		],
	])('is the value, then the day, then the month: %s', async (_name, pick) => {
		const { fixture, host } = await shownSettledHost();
		pick(shownDay(at(2025, 7, 1)));
		expect(host.told).toEqual(['value 2025-7-1', 'day 2025-7-1', 'month 2025-7-1']);
		await settle(fixture);
		expect(errors).toEqual([]);
	});

	const pickInsideAPick = async (): Promise<SettledHost> => {
		const { fixture, host } = await shownSettledHost();
		const { react } = host;
		host.react = () => {
			host.react = react;
			shownDay(at(2025, 6, 20)).click();
		};
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(host.control.value).toEqual(at(2025, 6, 20));
		expect(errors).toEqual([]);
		return host;
	};

	it('is only where the calendar still is after a pick inside the value handler of another pick', async () => {
		const { told } = await pickInsideAPick();
		expect(told).toEqual(['value 2025-7-1', 'value 2025-6-20', 'day 2025-6-20', 'month 2025-6-1']);
	});

	it.each(['the value handler', 'the form listener'])('is the day and the month also when %s throws', async (who) => {
		const handled = (error: unknown): void => {
			errors.push(String(error));
		};
		TestBed.configureTestingModule({ providers: [{ provide: ErrorHandler, useValue: { handleError: handled } }] });
		const { fixture, host } = await shownSettledHost();
		const fail = (): never => {
			throw new Error('the app failed');
		};
		if (who === 'the value handler') host.react = fail;
		else host.control.addValidators(fail);
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(host.told.filter((text) => !text.startsWith('value'))).toEqual(['day 2025-7-1', 'month 2025-7-1']);
		expect(errors.join()).toContain('the app failed');
	});

	it('ends with the place the value handler moved the calendar on to', async () => {
		const { fixture, host } = await shownSettledHost();
		host.react = () => {
			host.calendar()?.send({ type: 'month-picked', month: 8, position: 0 });
		};
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(host.told).toEqual(['value 2025-7-1', 'day 2025-9-1', 'month 2025-9-1']);
		expect(shownDay(at(2025, 9, 1)).tabIndex).toBe(0);
		expect(errors).toEqual([]);
	});

	it.each([
		{ name: 'its own month', month: undefined, days: ['2025-07-01'] },
		{ name: 'the month of its parent', month: at(2025, 6, 1), days: ['2025-06-15'] },
	])('is the day and the month in the time zone the value handler changed to: $name', async ({ month, days: told }) => {
		const { fixture, host } = await shownSettledHost();
		host.month.set(month);
		await settle(fixture);
		const zone = 'Pacific/Kiritimati';
		host.react = () => {
			host.zone.set(zone);
			fixture.detectChanges();
		};
		const focused: Date[] = [];
		const months: Date[] = [];
		host.calendar()?.focusedDateChange.subscribe((date) => focused.push(date));
		host.calendar()?.monthChange.subscribe((date) => months.push(date));
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		const written = (date: Date): string =>
			new Intl.DateTimeFormat('en-CA', { timeZone: zone, dateStyle: 'short' }).format(date);
		expect(focused.map(written)).toEqual(told);
		expect(months.map(written)).toEqual(['2025-07-01']);
		expect([...focused, ...months].map((date) => new BrnZonedDateAdapter(zone).getHours(date))).toEqual([0, 0]);
		expect(errors).toEqual([]);
	});

	it('still asks the parent for the month when the value handler focuses the day the calendar is on', async () => {
		const { fixture, host } = await shownSettledHost();
		host.month.set(at(2025, 6, 1));
		await settle(fixture);
		host.react = () => shownDay(at(2025, 6, 15)).focus();
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(host.told).toEqual(['value 2025-7-1', 'month 2025-7-1']);
		host.month.set(at(2025, 7, 1));
		await settle(fixture);
		expect(document.activeElement).toBe(shownDay(at(2025, 7, 1)));
		expect(errors).toEqual([]);
	});

	it.each(['the value handler', 'the form listener'])('is nothing more when %s removes the calendar', async (who) => {
		const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const { fixture, host } = await shownSettledHost();
		const remove = (): void => {
			host.shown.set(false);
			fixture.detectChanges();
		};
		if (who === 'the value handler') host.react = remove;
		else host.control.valueChanges.subscribe(remove);
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(host.calendar()).toBeUndefined();
		expect(host.told.filter((text) => !text.startsWith('value'))).toEqual([]);
		expect(warned).not.toHaveBeenCalled();
		expect(errors).toEqual([]);
	});
});
