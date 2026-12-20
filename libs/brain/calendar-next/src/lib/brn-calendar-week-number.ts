import { computed, Directive, ElementRef, inject, input } from '@angular/core';
import { BRN_CALENDAR, type BrnCalendarRef } from './brn-calendar-token';

@Directive({
	selector: '[brnCalendarWeekNumber]',
	exportAs: 'brnCalendarWeekNumber',
	host: { role: 'rowheader', '[attr.scope]': '_scope' },
})
export class BrnCalendarWeekNumber<D> {
	private readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;
	protected readonly _scope = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'TH' ? 'row' : null;

	public readonly week = input.required<readonly D[]>({ alias: 'brnCalendarWeekNumber' });

	public readonly weekNumber = computed(() => {
		const first = this.week().at(0);
		return first === undefined ? null : this._calendar.weekNumber(first);
	});
}

@Directive({
	selector: 'th[brnCalendarWeekNumberHeader]',
	exportAs: 'brnCalendarWeekNumberHeader',
	host: { scope: 'col' },
})
export class BrnCalendarWeekNumberHeader {}
