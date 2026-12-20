import { computed, Directive, inject, input } from '@angular/core';
import { BRN_CALENDAR, BRN_CALENDAR_GRID, type BrnCalendarGridRef, type BrnCalendarRef } from './brn-calendar-token';

@Directive({
	selector: '[brnCalendarCell]',
	exportAs: 'brnCalendarCell',
	host: {
		role: 'gridcell',
		'[attr.aria-selected]': 'marks().selected || marks().rangeMiddle',
		'[attr.aria-disabled]': 'marks().disabled',
		'[attr.data-selected]': 'marks().selected ? "" : null',
		'[attr.data-selected-single]': 'marks().selectedSingle ? "true" : null',
		'[attr.data-focused]': 'marks().focused ? "" : null',
		'[attr.data-disabled]': 'marks().disabled ? "" : null',
		'[attr.data-outside]': 'marks().outside ? "" : null',
		'[attr.data-today]': 'marks().today ? "" : null',
		'[attr.data-hidden]': 'marks().hidden ? "" : null',
		'[attr.data-modifiers]': 'marks().modifiers.length > 0 ? marks().modifiers.join(" ") : null',
		'[attr.data-range-start]': 'marks().rangeStart ? "" : null',
		'[attr.data-range-end]': 'marks().rangeEnd ? "" : null',
		'[attr.data-range-middle]': 'marks().rangeMiddle ? "" : null',
	},
})
export class BrnCalendarCell<D> {
	private readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;
	private readonly _grid = inject(BRN_CALENDAR_GRID) as BrnCalendarGridRef<D>;

	public readonly date = input.required<D>({ alias: 'brnCalendarCell' });

	public readonly marks = computed(() => this._calendar.marks(this._grid.month(), this.date()));
}
