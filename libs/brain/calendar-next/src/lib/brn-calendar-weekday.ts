import { Directive } from '@angular/core';

@Directive({
	selector: 'th[brnCalendarWeekday]',
	exportAs: 'brnCalendarWeekday',
	host: { scope: 'col' },
})
export class BrnCalendarWeekday {}
