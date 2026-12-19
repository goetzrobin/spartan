import { By } from '@angular/platform-browser';
import {
	at,
	cellOf,
	dayButton,
	days,
	grid,
	label,
	next,
	previous,
	renderCalendar,
	tabbable,
	text,
	ymd,
} from './brn-calendar-host.test';
import { BrnCalendarRoot } from './brn-calendar-root';

describe('BrnCalendarRoot (ng-primitives NgpDatePicker)', () => {
	describe('roles & grid attributes', () => {
		it('should expose role="grid" on the grid [ngdp-31]', async () => {
			await renderCalendar();
			expect(grid()).toHaveAttribute('role', 'grid');
		});

		it('should label the grid with the calendar label via aria-labelledby [ngdp-32]', async () => {
			await renderCalendar();
			expect(label().id).toBeTruthy();
			expect(grid()).toHaveAttribute('aria-labelledby', label().id);
		});

		it('should render each week as a row [ngdp-33]', async () => {
			await renderCalendar((h) => h.header.set(false));
			expect(grid().querySelectorAll('tr')).toHaveLength(6);
			expect(document.querySelectorAll('[role="row"], tr')).toHaveLength(6);
		});

		it('should expose role="gridcell" on every day cell [ngdp-34]', async () => {
			await renderCalendar();
			expect(document.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
		});

		it('should apply a roving tabindex with exactly one tabbable day [ngdp-35]', async () => {
			await renderCalendar();
			expect(document.querySelectorAll('[data-brn-calendar-day][tabindex="0"]')).toHaveLength(1);
			expect(text(tabbable())).toBe('15');
			for (const button of days()) {
				if (button !== tabbable()) expect(button).toHaveAttribute('tabindex', '-1');
			}
		});

		it('should mark the grid as disabled when the picker is disabled [ngdp-36]', async () => {
			await renderCalendar((h) => h.disabled.set(true));
			expect(grid()).toHaveAttribute('data-disabled', '');
		});
	});

	describe('day accessible name', () => {
		it('should not label every day cell with the shared month label [ngdp-37]', async () => {
			await renderCalendar();
			const cells = Array.from(document.querySelectorAll('[role="gridcell"]'));
			for (const cell of cells) expect(cell).not.toHaveAttribute('aria-labelledby', label().id);
			expect(cells.find((cell) => text(cell) === '15')).toBeTruthy();
		});
	});

	describe('month navigation', () => {
		it('should navigate to the next month when the next button is clicked [ngdp-38]', async () => {
			const { host } = await renderCalendar();
			next().click();
			expect(ymd(host.focusChanges.at(-1))).toBe('2025-9-15');
		});

		it('should navigate to the previous month when the previous button is clicked [ngdp-39]', async () => {
			const { host } = await renderCalendar();
			previous().click();
			expect(ymd(host.focusChanges.at(-1))).toBe('2025-7-15');
		});

		it('should re-render the grid rows after navigating to a shorter month [ngdp-40]', async () => {
			const { host, update } = await renderCalendar((h) => h.defaultFocusedDate.set(at(2025, 1, 15)));
			next().click();
			await update();
			expect(host.focusChanges.at(-1)?.getMonth()).toBe(1);
			expect(text(tabbable())).toBe('15');
			expect(text(days().at(-1) ?? null)).toBe('1');
		});
	});

	describe('day selection', () => {
		it('should emit dateChange with the clicked date [ngdp-41]', async () => {
			const { host } = await renderCalendar();
			dayButton(20).click();
			expect(ymd(host.changes.at(-1) as Date)).toBe('2025-8-20');
		});

		it('should mark the selected day with aria-selected and data-selected [ngdp-42]', async () => {
			const { update } = await renderCalendar();
			dayButton(20).click();
			await update();
			expect(dayButton(20)).toHaveAttribute('data-selected', '');
			expect(cellOf(dayButton(20))).toHaveAttribute('aria-selected', 'true');
			expect(cellOf(dayButton(20))).toHaveAttribute('data-selected', '');
		});

		it('should reflect a controlled selected date [ngdp-43]', async () => {
			await renderCalendar((h) => h.value.set(at(2025, 8, 10)));
			expect(cellOf(dayButton(10))).toHaveAttribute('aria-selected', 'true');
			expect(dayButton(10)).toHaveAttribute('data-selected', '');
			expect(cellOf(dayButton(11))).toHaveAttribute('aria-selected', 'false');
		});

		it('should not emit dateChange when the whole picker is disabled [ngdp-44]', async () => {
			const { host } = await renderCalendar((h) => h.disabled.set(true));
			dayButton(20).click();
			dayButton(20).dispatchEvent(new MouseEvent('click', { bubbles: true }));
			expect(host.changes).toEqual([]);
		});
	});

	describe('today & selected marking', () => {
		it('should mark today with data-today [ngdp-45]', async () => {
			const today = new Date();
			await renderCalendar((h) => h.defaultFocusedDate.set(today));
			const marked = days().filter(
				(button) => button.hasAttribute('data-today') && !button.hasAttribute('data-outside'),
			);
			expect(marked).toHaveLength(1);
			expect(text(marked[0] ?? null)).toBe(String(today.getDate()));
		});

		it('should mark days outside the focused month with data-outside-month [ngdp-46]', async () => {
			await renderCalendar();
			expect(days().filter((button) => button.hasAttribute('data-outside')).length).toBeGreaterThan(0);
		});
	});

	describe('preserve time on select', () => {
		it('should preserve the existing time when selecting with preserveTime=true [ngdp-64]', async () => {
			const { host } = await renderCalendar((h) => {
				h.preserveTime.set(true);
				h.defaultValue.set(new Date(2025, 7, 1, 14, 30, 45, 123));
			});
			dayButton(5).click();
			const emitted = host.changes.at(-1) as Date;
			expect(emitted.getDate()).toBe(5);
			expect(emitted.getHours()).toBe(14);
			expect(emitted.getMinutes()).toBe(30);
			expect(emitted.getSeconds()).toBe(45);
			expect(emitted.getMilliseconds()).toBe(123);
		});

		it('should not emit dateChange when select is called with emit:false [ngdp-65]', async () => {
			const { fixture, host, update } = await renderCalendar();
			const root = fixture.debugElement.query(By.directive(BrnCalendarRoot)).injector.get(BrnCalendarRoot);
			root.setValue(new Date(2025, 7, 5));
			await update();
			expect(host.changes).toEqual([]);
			expect(host.details).toEqual([]);
			expect(dayButton(5)).toHaveAttribute('data-selected', '');
		});
	});

	describe('controlled date', () => {
		it('should reflect a controlled date binding [ngdp-66]', async () => {
			await renderCalendar((h) => h.value.set(at(2025, 8, 15)));
			expect(dayButton(15)).toHaveAttribute('data-selected', '');
			expect(dayButton(20)).not.toHaveAttribute('data-selected');
		});

		it('should emit dateChange on click but keep the controlled selection when the parent does not write it back [ngdp-67]', async () => {
			const { host, update } = await renderCalendar((h) => {
				h.value.set(at(2025, 8, 15));
				h.roundTrip.set(false);
			});
			dayButton(20).click();
			await update();
			expect(ymd(host.changes.at(-1) as Date)).toBe('2025-8-20');
			expect(dayButton(15)).toHaveAttribute('data-selected', '');
			expect(dayButton(20)).not.toHaveAttribute('data-selected');
		});
	});

	describe('defaultDate (uncontrolled)', () => {
		it('should select the default date on init [ngdp-68]', async () => {
			await renderCalendar((h) => h.defaultValue.set(at(2025, 8, 15)));
			expect(dayButton(15)).toHaveAttribute('data-selected', '');
		});

		it('should let a click override the default date [ngdp-69]', async () => {
			const { update } = await renderCalendar((h) => h.defaultValue.set(at(2025, 8, 15)));
			dayButton(20).click();
			await update();
			expect(dayButton(20)).toHaveAttribute('data-selected', '');
			expect(dayButton(15)).not.toHaveAttribute('data-selected');
		});

		it('should prefer a controlled date over the default date [ngdp-70]', async () => {
			await renderCalendar((h) => {
				h.value.set(at(2025, 8, 20));
				h.defaultValue.set(at(2025, 8, 15));
			});
			expect(dayButton(20)).toHaveAttribute('data-selected', '');
			expect(dayButton(15)).not.toHaveAttribute('data-selected');
		});
	});

	describe('defaultFocusedDate (uncontrolled)', () => {
		it('should apply the roving tabindex to the default focused date on init [ngdp-71]', async () => {
			await renderCalendar((h) => h.defaultFocusedDate.set(at(2025, 8, 10)));
			expect(text(tabbable())).toBe('10');
		});
	});
});
