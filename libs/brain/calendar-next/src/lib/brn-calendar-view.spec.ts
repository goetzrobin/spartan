import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnCalendarImports, BrnCalendarRoot } from '../index';
import { at, one, press, settle, text, ymd } from './brn-calendar-host.test';

@Component({
	selector: 'brn-test-calendar-views',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			#calendar="brnCalendarRoot"
			[defaultFocusedDate]="start"
			[today]="start"
			[min]="min()"
			[max]="max()"
			[disabled]="disabled()"
			[dir]="dir()"
			(focusedDateChange)="focusChanges.push($event)"
			(monthChange)="monthChanges.push($event)"
		>
			<button brnCalendarPreviousMonth>prev</button>
			<button brnCalendarViewTrigger="days" data-testid="to-days">days</button>
			<button brnCalendarViewTrigger="months" data-testid="to-months">months</button>
			<button brnCalendarViewTrigger="years" data-testid="to-years">years</button>
			<button brnCalendarNextMonth>next</button>
			<output data-testid="years">{{ calendar.viewYears().start }}-{{ calendar.viewYears().end }}</output>
			@switch (calendar.view()) {
				@case ('months') {
					@for (cell of calendar.viewCells(); track cell.value) {
						<button [brnCalendarMonthCell]="cell">m{{ cell.value }}</button>
					}
				}
				@case ('years') {
					@for (cell of calendar.viewCells(); track cell.value) {
						<button [brnCalendarYearCell]="cell">{{ cell.value }}</button>
					}
				}
				@case ('days') {
					<table brnCalendarGrid #grid="brnCalendarGrid">
						<tbody>
							@for (week of grid.weeks(); track $index) {
								<tr>
									@for (day of week; track day.getTime()) {
										<td [brnCalendarCell]="day">
											<button [brnCalendarDay]="day">{{ day.getDate() }}</button>
										</td>
									}
								</tr>
							}
						</tbody>
					</table>
				}
			}
		</div>
	`,
})
class BrnTestCalendarViews {
	public readonly start = at(2026, 5, 15);
	public readonly min = signal<Date | undefined>(undefined);
	public readonly max = signal<Date | undefined>(undefined);
	public readonly disabled = signal(false);
	public readonly dir = signal<'ltr' | 'rtl' | undefined>(undefined);
	public readonly focusChanges: Date[] = [];
	public readonly monthChanges: Date[] = [];
	public readonly calendar = viewChild.required<BrnCalendarRoot<Date>>('calendar');
}

async function renderViews(configure: (host: BrnTestCalendarViews) => void = () => undefined) {
	const fixture = TestBed.createComponent(BrnTestCalendarViews);
	configure(fixture.componentInstance);
	await settle(fixture);
	const host = fixture.componentInstance;
	const click = async (selector: string): Promise<void> => {
		one<HTMLButtonElement>(selector).click();
		await settle(fixture);
	};
	const cells = (): HTMLButtonElement[] =>
		Array.from(document.querySelectorAll<HTMLButtonElement>('[data-brn-calendar-cell]'));
	const cell = (label: string): HTMLButtonElement => {
		const found = cells().find((button) => text(button) === label);
		if (found === undefined) throw new Error(`no cell ${label}`);
		return found;
	};
	const key = async (name: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> => {
		const event = press(document.activeElement as HTMLElement, name, init);
		await settle(fixture);
		return event;
	};
	const tabStop = (): string => text(cells().find((button) => button.tabIndex === 0) ?? null);
	return { fixture, host, click, cells, cell, key, tabStop, update: () => settle(fixture) };
}

const TO_MONTHS = '[data-testid="to-months"]';
const TO_YEARS = '[data-testid="to-years"]';
const TO_DAYS = '[data-testid="to-days"]';

describe('BrnCalendarViewTrigger', () => {
	it('starts in the days view with its own trigger disabled and no view cells', async () => {
		const { host, cells } = await renderViews();
		expect(host.calendar().view()).toBe('days');
		expect(one(TO_DAYS)).toBeDisabled();
		expect(one(TO_MONTHS)).toBeEnabled();
		expect(one(TO_MONTHS)).toHaveAttribute('data-view', 'days');
		expect(cells()).toHaveLength(0);
		expect(document.querySelectorAll('[data-brn-calendar-day]').length).toBeGreaterThan(27);
	});

	it('opens the months view on the year of the focused date, one tab stop on its month', async () => {
		const { host, click, cells, tabStop, cell } = await renderViews();
		await click(TO_MONTHS);
		expect(host.calendar().state().kind).toBe('months');
		expect(one(TO_MONTHS)).toBeDisabled();
		expect(one(TO_MONTHS)).toHaveAttribute('data-view', 'months');
		expect(cells().map(text)).toEqual(Array.from({ length: 12 }, (_, month) => `m${month}`));
		expect(tabStop()).toBe('m4');
		expect(cell('m4')).toHaveAttribute('aria-pressed', 'true');
		expect(cell('m4')).toHaveAttribute('data-selected', '');
		expect(cell('m4')).toHaveAttribute('data-today', '');
		expect(cell('m5')).toHaveAttribute('aria-pressed', 'false');
		expect(text(one('[data-testid="years"]'))).toBe('2026-2026');
		expect(document.querySelectorAll('[data-brn-calendar-day]')).toHaveLength(0);
	});

	it('opens the years view on the page of twelve years that holds the focused year', async () => {
		const { click, cells, tabStop } = await renderViews();
		await click(TO_YEARS);
		expect(cells().map(text)).toEqual(Array.from({ length: 12 }, (_, index) => String(2016 + index)));
		expect(tabStop()).toBe('2026');
		expect(text(one('[data-testid="years"]'))).toBe('2016-2027');
	});

	it('goes back to the days view without moving the calendar and without an output', async () => {
		const { host, click } = await renderViews();
		await click(TO_YEARS);
		await click(TO_DAYS);
		expect(host.calendar().state()).toEqual({ kind: 'resting', focused: at(2026, 5, 15), month: at(2026, 5, 1) });
		expect(host.focusChanges).toEqual([]);
		expect(host.monthChanges).toEqual([]);
	});

	it('opens nothing while the calendar is disabled', async () => {
		const { host } = await renderViews((configured) => configured.disabled.set(true));
		expect(one(TO_MONTHS)).toBeDisabled();
		expect(one(TO_MONTHS)).toHaveAttribute('data-disabled', '');
		expect(host.calendar().send({ type: 'view-opened', view: 'months' })).toEqual({
			kind: 'stepped',
			result: 'ignored',
		});
		expect(host.calendar().view()).toBe('days');
	});
});

describe('BrnCalendarYearCell and BrnCalendarMonthCell', () => {
	it('picks a year, then a month, and lands on the same day of that month with focus on it', async () => {
		const { host, click, cell, tabStop, update } = await renderViews();
		await click(TO_YEARS);
		cell('2024').click();
		await update();
		expect(host.calendar().view()).toBe('months');
		expect(tabStop()).toBe('m4');
		expect(document.activeElement).toBe(cell('m4'));
		expect(text(one('[data-testid="years"]'))).toBe('2024-2024');
		expect(host.focusChanges).toEqual([]);
		cell('m1').click();
		await update();
		expect(host.calendar().state()).toEqual({ kind: 'active', focused: at(2024, 2, 15), month: at(2024, 2, 1) });
		expect(host.focusChanges.map(ymd)).toEqual([ymd(at(2024, 2, 15))]);
		expect(host.monthChanges.map(ymd)).toEqual([ymd(at(2024, 2, 1))]);
		expect(document.activeElement).toHaveAttribute('data-brn-calendar-day', '2024-1-15');
	});

	it('moves the tab stop and focus with the arrow, Home, End and page keys in the months view', async () => {
		const { click, cell, key, tabStop } = await renderViews();
		await click(TO_MONTHS);
		cell('m4').focus();
		const moves: [string, string, string][] = [
			['ArrowRight', 'm5', '2026-2026'],
			['ArrowDown', 'm9', '2026-2026'],
			['ArrowLeft', 'm8', '2026-2026'],
			['ArrowUp', 'm4', '2026-2026'],
			['Home', 'm0', '2026-2026'],
			['ArrowLeft', 'm11', '2025-2025'],
			['End', 'm11', '2025-2025'],
			['PageDown', 'm11', '2026-2026'],
			['PageUp', 'm11', '2025-2025'],
		];
		for (const [name, stop, years] of moves) {
			const event = await key(name);
			expect([name, tabStop(), text(one('[data-testid="years"]'))]).toEqual([name, stop, years]);
			expect(document.activeElement).toBe(cell(stop));
			expect(event.defaultPrevented).toBe(true);
		}
	});

	it('moves from the cell that had the key when focus is on a cell that is not the tab stop', async () => {
		const { click, cell, key, tabStop } = await renderViews();
		await click(TO_MONTHS);
		cell('m7').focus();
		await key('ArrowRight');
		expect(tabStop()).toBe('m8');
		expect(document.activeElement).toBe(cell('m8'));
	});

	it('moves from the cell focus came back to after an earlier key had moved the cursor away from it', async () => {
		const { click, cell, key, tabStop, update } = await renderViews();
		await click(TO_MONTHS);
		cell('m4').focus();
		await key('ArrowRight');
		expect(document.activeElement).toBe(cell('m5'));
		cell('m4').focus();
		await update();
		expect(tabStop()).toBe('m4');
		await key('ArrowRight');
		expect(tabStop()).toBe('m5');
		expect(document.activeElement).toBe(cell('m5'));
	});

	it('moves two cells when two arrow keys reach the same cell before a render', async () => {
		const { click, cell, tabStop, update } = await renderViews();
		await click(TO_MONTHS);
		const first = cell('m4');
		first.focus();
		press(first, 'ArrowRight');
		press(first, 'ArrowRight');
		await update();
		expect(tabStop()).toBe('m6');
		expect(document.activeElement).toBe(cell('m6'));
	});

	it('moves by a year per cell and by a page with the page keys in the years view', async () => {
		const { click, cell, key, tabStop } = await renderViews();
		await click(TO_YEARS);
		cell('2026').focus();
		const moves: [string, string][] = [
			['ArrowRight', '2027'],
			['ArrowRight', '2028'],
			['ArrowUp', '2024'],
			['Home', '2016'],
			['End', '2027'],
			['PageDown', '2039'],
			['PageUp', '2027'],
		];
		for (const [name, stop] of moves) {
			await key(name);
			expect([name, tabStop()]).toEqual([name, stop]);
			expect(document.activeElement).toBe(cell(stop));
		}
	});

	it('mirrors the left and right arrow keys in a right-to-left calendar', async () => {
		const { click, cell, key, tabStop } = await renderViews((configured) => configured.dir.set('rtl'));
		await click(TO_MONTHS);
		cell('m4').focus();
		await key('ArrowRight');
		expect(tabStop()).toBe('m3');
	});

	it('leaves keys with a modifier and other keys to the browser', async () => {
		const { click, cell, key, tabStop } = await renderViews();
		await click(TO_MONTHS);
		cell('m4').focus();
		expect((await key('ArrowRight', { altKey: true })).defaultPrevented).toBe(false);
		expect((await key('a')).defaultPrevented).toBe(false);
		expect(tabStop()).toBe('m4');
	});

	it('disables the months and years outside min and max and stops the keys at them', async () => {
		const { click, cell, key, tabStop, cells } = await renderViews((configured) => {
			configured.min.set(at(2026, 3, 10));
			configured.max.set(at(2027, 2, 20));
		});
		await click(TO_MONTHS);
		expect(
			cells()
				.filter((button) => button.disabled)
				.map(text),
		).toEqual(['m0', 'm1']);
		expect(cell('m1')).toHaveAttribute('data-disabled', '');
		cell('m4').focus();
		await key('Home');
		expect(tabStop()).toBe('m4');
		await click(TO_YEARS);
		expect(
			cells()
				.filter((button) => !button.disabled)
				.map(text),
		).toEqual(['2026', '2027']);
	});

	it('steps a year in the months view and a page in the years view with the previous and next buttons', async () => {
		const { host, click, tabStop } = await renderViews();
		await click(TO_MONTHS);
		await click('[brnCalendarNextMonth]');
		expect(text(one('[data-testid="years"]'))).toBe('2027-2027');
		await click(TO_YEARS);
		await click('[brnCalendarPreviousMonth]');
		expect(text(one('[data-testid="years"]'))).toBe('2004-2015');
		expect(tabStop()).toBe('2015');
		expect(host.focusChanges).toEqual([]);
		expect(host.monthChanges).toEqual([]);
	});

	it('disables the previous and next buttons where the next year or page is outside min and max', async () => {
		const { click } = await renderViews((configured) => {
			configured.min.set(at(2026, 1, 1));
			configured.max.set(at(2028, 12, 31));
		});
		await click(TO_MONTHS);
		expect(one('[brnCalendarPreviousMonth]')).toHaveAttribute('aria-disabled', 'true');
		expect(one('[brnCalendarNextMonth]')).not.toHaveAttribute('aria-disabled');
		await click(TO_YEARS);
		expect(one('[brnCalendarPreviousMonth]')).toHaveAttribute('aria-disabled', 'true');
		expect(one('[brnCalendarNextMonth]')).not.toHaveAttribute('aria-disabled');
	});
});

describe('a held key on a cell', () => {
	it.each([
		['year', TO_YEARS, 'years'],
		['month', TO_MONTHS, 'months'],
	])('does not press the %s it moved to', async (_name, trigger, view) => {
		const { host, click, cells, key } = await renderViews();
		await click(trigger);
		cells()
			.find((button) => button.tabIndex === 0)
			?.focus();
		expect((await key('Enter', { repeat: true })).defaultPrevented).toBe(true);
		expect((await key('Enter', { repeat: true, shiftKey: true })).defaultPrevented).toBe(true);
		expect((await key('Enter')).defaultPrevented).toBe(false);
		expect((await key(' ', { repeat: true })).defaultPrevented).toBe(false);
		expect(host.calendar().view()).toBe(view);
	});
});
