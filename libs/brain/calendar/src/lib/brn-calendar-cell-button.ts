import { computed, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import { injectBrnCalendarMonth } from './brn-calendar-month';
import { injectBrnCalendar } from './brn-calendar.token';
import { findEnabledDate } from './utils/find-enabled-date';

@Directive({
	selector: 'button[brnCalendarCellButton]',
	exportAs: 'brnCalendarCellButton',
	host: {
		role: 'gridcell',
		'[tabindex]': 'focusable() ? 0 : -1',
		type: 'button',
		'[attr.data-outside]': '!selected() && outside() && (!end() && !start())? true : null',
		'[attr.data-today]': 'today() && !selected() ? true : null',
		'[attr.data-selected-single]': 'selected() && !start() && !end() && !betweenRange() ? true : null',
		'[attr.data-disabled]': 'disabled() ? true : null',
		'[attr.aria-selected]': 'selected() ? true : null',
		'[attr.aria-disabled]': 'disabled() ? true : null',
		'[attr.data-range-start]': 'start() ? true : null',
		'[attr.data-range-end]': 'end() ? true : null',
		'[attr.data-highlighted]': 'highlighted() ? true : null',
		'[attr.data-range-middle]': 'betweenRange() ? true : null',
		'[disabled]': 'disabled()',
		'(click)': '_calendar.selectDate(date())',
		'(keydown.arrowLeft)': 'focusPrevious($event)',
		'(keydown.arrowRight)': 'focusNext($event)',
		'(keydown.arrowUp)': 'focusAbove($event)',
		'(keydown.arrowDown)': 'focusBelow($event)',
		'(keydown.home)': 'focusFirst($event)',
		'(keydown.end)': 'focusLast($event)',
		'(keydown.pageUp)': 'focusPreviousMonth($event)',
		'(keydown.pageDown)': 'focusNextMonth($event)',
	},
})
export class BrnCalendarCellButton<T> {
	/** Access the date adapter */
	protected readonly _dateAdapter = injectDateAdapter<T>();

	private readonly _destroyRef = inject(DestroyRef);

	/** Access the calendar component */
	protected readonly _calendar = injectBrnCalendar<T>();

	/** Access the month this cell belongs to, if rendering multiple months */
	private readonly _month = injectBrnCalendarMonth<T>();

	/** Access the element ref */
	private readonly _elementRef = inject<ElementRef<HTMLButtonElement>>(ElementRef);

	/** The date this cell represents */
	public readonly date = input.required<T>();

	/** Whether this date is currently selected */
	public readonly selected = computed(() => this._calendar.isSelected(this.date()));
	public readonly start = computed(() => this._calendar.isStartOfRange(this.date()));
	public readonly end = computed(() => this._calendar.isEndOfRange(this.date()));
	public readonly betweenRange = computed(() => this._calendar.isBetweenRange(this.date()));
	public readonly highlighted = computed(() =>
		this._calendar.highlightDays().some((d) => this._dateAdapter.isSameDay(this.date(), d)),
	);

	/**
	 * Whether this date is focusable.
	 * Days outside of their month are never focusable, as the same date is also rendered within its own month.
	 */
	public readonly focusable = computed(
		() => !this.disabled() && !this.outside() && this._dateAdapter.isSameDay(this._calendar.focusedDate(), this.date()),
	);

	/** Whether this date is outside of the month it is rendered in */
	public readonly outside = computed(() => {
		const month = this._month?.month() ?? this._calendar.focusedDate();
		return !this._dateAdapter.isSameMonth(this.date(), month);
	});

	/** Whether this date is today */
	public readonly today = computed(() => this._dateAdapter.isSameDay(this.date(), this._dateAdapter.now()));

	/** Whether this date is disabled */
	public readonly disabled = computed(() => this._calendar.isDateDisabled(this.date()) || this._calendar.disabled());

	constructor() {
		this._calendar.registerCalendarCell(this);

		this._destroyRef.onDestroy(() => {
			this._calendar.unregisterCalendarCell(this);
		});
	}

	/**
	 * Focus the previous cell.
	 */
	protected focusPrevious(event: Event): void {
		event.preventDefault();
		event.stopPropagation();

		// in rtl, the arrow keys are reversed.
		const targetDate = this._dateAdapter.add(this._calendar.focusedDate(), {
			days: this.getDirection() === 'rtl' ? 1 : -1,
		});

		this.focusEnabledDate(targetDate, this.getDirection() === 'rtl' ? 1 : -1);
	}

	/**
	 * Focus the next cell.
	 */
	protected focusNext(event: Event): void {
		event.preventDefault();
		event.stopPropagation();

		const targetDate = this._dateAdapter.add(this._calendar.focusedDate(), {
			days: this.getDirection() === 'rtl' ? -1 : 1,
		});

		this.focusEnabledDate(targetDate, this.getDirection() === 'rtl' ? -1 : 1);
	}

	/**
	 * Focus the above cell.
	 */
	protected focusAbove(event: Event): void {
		event.preventDefault();
		event.stopPropagation();
		this.focusEnabledDate(this._dateAdapter.subtract(this._calendar.focusedDate(), { days: 7 }), -1);
	}

	/**
	 * Focus the below cell.
	 */
	protected focusBelow(event: Event): void {
		event.preventDefault();
		event.stopPropagation();
		this.focusEnabledDate(this._dateAdapter.add(this._calendar.focusedDate(), { days: 7 }), 1);
	}

	/**
	 * Focus the first date of the month.
	 */
	protected focusFirst(event: Event): void {
		event.preventDefault();
		event.stopPropagation();
		this.focusEnabledDate(
			this._dateAdapter.startOfMonth(this._calendar.focusedDate()),
			1,
			this._dateAdapter.endOfMonth(this._calendar.focusedDate()),
		);
	}

	/**
	 * Focus the last date of the month.
	 */
	protected focusLast(event: Event): void {
		event.preventDefault();
		event.stopPropagation();
		this.focusEnabledDate(
			this._dateAdapter.endOfMonth(this._calendar.focusedDate()),
			-1,
			this._dateAdapter.startOfMonth(this._calendar.focusedDate()),
		);
	}

	/**
	 * Focus the same date in the previous month.
	 */
	protected focusPreviousMonth(event: Event): void {
		event.preventDefault();
		event.stopPropagation();

		const date = this._dateAdapter.getDate(this._calendar.focusedDate());

		let previousMonthTarget = this._dateAdapter.startOfMonth(this._calendar.focusedDate());
		previousMonthTarget = this._dateAdapter.subtract(previousMonthTarget, { months: 1 });

		const lastDay = this._dateAdapter.endOfMonth(previousMonthTarget);

		// if we are on a date that does not exist in the previous month, we should focus the last day of the month.
		if (date > this._dateAdapter.getDate(lastDay)) {
			this.focusEnabledDate(lastDay, -1);
		} else {
			this.focusEnabledDate(this._dateAdapter.set(previousMonthTarget, { day: date }), -1);
		}
	}

	/**
	 * Focus the same date in the next month.
	 */
	protected focusNextMonth(event: Event): void {
		event.preventDefault();
		event.stopPropagation();

		const date = this._dateAdapter.getDate(this._calendar.focusedDate());

		let nextMonthTarget = this._dateAdapter.startOfMonth(this._calendar.focusedDate());
		nextMonthTarget = this._dateAdapter.add(nextMonthTarget, { months: 1 });

		const lastDay = this._dateAdapter.endOfMonth(nextMonthTarget);

		// if we are on a date that does not exist in the next month, we should focus the last day of the month.
		if (date > this._dateAdapter.getDate(lastDay)) {
			this.focusEnabledDate(lastDay, 1);
		} else {
			this.focusEnabledDate(this._dateAdapter.set(nextMonthTarget, { day: date }), 1);
		}
	}

	private focusEnabledDate(target: T, direction: 1 | -1, boundary?: T): void {
		let min = this._calendar.min();
		let max = this._calendar.max();
		if (boundary !== undefined) {
			if (direction === 1 && (max === undefined || this._dateAdapter.isBefore(boundary, max))) max = boundary;
			if (direction === -1 && (min === undefined || this._dateAdapter.isAfter(boundary, min))) min = boundary;
		}
		const date = findEnabledDate(target, direction, this._dateAdapter, (day) => this._calendar.isDateDisabled(day), {
			min,
			max,
		});
		if (date !== undefined) this._calendar.setFocusedDate(date);
	}

	/**
	 * Get the direction of the element.
	 */
	private getDirection(): 'ltr' | 'rtl' {
		return getComputedStyle(this._elementRef.nativeElement).direction === 'rtl' ? 'rtl' : 'ltr';
	}

	focus(): void {
		this._elementRef.nativeElement.focus();
	}
}
