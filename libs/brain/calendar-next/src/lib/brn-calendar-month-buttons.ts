import { Directive, inject } from '@angular/core';
import { BRN_CALENDAR, type BrnCalendarRef } from './brn-calendar-token';

@Directive({
	selector: 'button[brnCalendarPreviousMonth]',
	exportAs: 'brnCalendarPreviousMonth',
	host: {
		type: 'button',
		'[disabled]': '_calendar.previousDisabled()',
		'[attr.aria-disabled]': '_calendar.previousDisabled() ? "true" : null',
		'[attr.data-disabled]': '_calendar.previousDisabled() ? "" : null',
		'(click)': '_calendar.send({ type: "previous-month-pressed" })',
	},
})
export class BrnCalendarPreviousMonth<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;
}

@Directive({
	selector: 'button[brnCalendarNextMonth]',
	exportAs: 'brnCalendarNextMonth',
	host: {
		type: 'button',
		'[disabled]': '_calendar.nextDisabled()',
		'[attr.aria-disabled]': '_calendar.nextDisabled() ? "true" : null',
		'[attr.data-disabled]': '_calendar.nextDisabled() ? "" : null',
		'(click)': '_calendar.send({ type: "next-month-pressed" })',
	},
})
export class BrnCalendarNextMonth<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;
}
