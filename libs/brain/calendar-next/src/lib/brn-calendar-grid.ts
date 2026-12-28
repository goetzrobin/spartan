import { computed, Directive, forwardRef, inject, input } from '@angular/core';
import { brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import {
	BRN_CALENDAR,
	BRN_CALENDAR_GRID,
	type BrnCalendarGridRef,
	brnCalendarPartMonth,
	type BrnCalendarRef,
} from './brn-calendar-token';
import { brnCalendarWeekdays, brnCalendarWeeks } from './model/brn-calendar-views';

@Directive({
	selector: '[brnCalendarGrid]',
	exportAs: 'brnCalendarGrid',
	providers: [{ provide: BRN_CALENDAR_GRID, useExisting: forwardRef(() => BrnCalendarGrid) }],
	host: {
		role: 'grid',
		'[attr.aria-labelledby]': '_calendar.labelId(month())',
		'[attr.aria-multiselectable]': '_multiselectable()',
		'[attr.aria-readonly]': '_calendar.context().readOnly ? "true" : null',
		'[attr.data-disabled]': '_calendar.disabled() ? "" : null',
	},
})
export class BrnCalendarGrid<D> implements BrnCalendarGridRef<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	public readonly monthInput = input<D | undefined, BrnUnset<D>>(undefined, { alias: 'month', transform: brnOptional });

	public readonly month = computed(() => brnCalendarPartMonth(this._calendar, this.monthInput()));
	public readonly weeks = computed(() => brnCalendarWeeks(this._calendar.context(), this.month()));
	public readonly weekdays = computed(() => brnCalendarWeekdays(this._calendar.context(), this.month()));
	protected readonly _multiselectable = computed(() =>
		this._calendar.context().selection.mode === 'single' ? null : 'true',
	);
}
