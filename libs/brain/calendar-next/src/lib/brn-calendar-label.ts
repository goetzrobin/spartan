import { computed, Directive, inject, input } from '@angular/core';
import { brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { BRN_CALENDAR, type BrnCalendarRef } from './brn-calendar-token';

@Directive({
	selector: '[brnCalendarLabel]',
	exportAs: 'brnCalendarLabel',
	host: {
		'[attr.id]': 'labelId()',
		'aria-live': 'polite',
		'[attr.data-disabled]': '_calendar.disabled() ? "" : null',
	},
})
export class BrnCalendarLabel<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	public readonly monthInput = input<D | undefined, BrnUnset<D>>(undefined, { alias: 'month', transform: brnOptional });

	public readonly month = computed(() => this.monthInput() ?? this._calendar.place().month);
	public readonly labelId = computed(() => this._calendar.labelId(this.month()));
}
