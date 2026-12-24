import { Directive, inject } from '@angular/core';
import { brnDefaultButtonType } from '@spartan-ng/brain/core';
import { BRN_CALENDAR, type BrnCalendarRef } from './brn-calendar-token';

@Directive({
	selector: 'button[brnCalendarPreviousMonth]',
	exportAs: 'brnCalendarPreviousMonth',
	host: {
		'[attr.tabindex]': '_calendar.previousDisabled() ? "-1" : null',
		'[attr.aria-disabled]': '_calendar.previousDisabled() ? "true" : null',
		'[attr.data-disabled]': '_calendar.previousDisabled() ? "" : null',
		'(click)': '_calendar.send({ type: "previous-month-pressed" })',
	},
})
export class BrnCalendarPreviousMonth<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	constructor() {
		brnDefaultButtonType();
	}
}

@Directive({
	selector: 'button[brnCalendarNextMonth]',
	exportAs: 'brnCalendarNextMonth',
	host: {
		'[attr.tabindex]': '_calendar.nextDisabled() ? "-1" : null',
		'[attr.aria-disabled]': '_calendar.nextDisabled() ? "true" : null',
		'[attr.data-disabled]': '_calendar.nextDisabled() ? "" : null',
		'(click)': '_calendar.send({ type: "next-month-pressed" })',
	},
})
export class BrnCalendarNextMonth<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	constructor() {
		brnDefaultButtonType();
	}
}
