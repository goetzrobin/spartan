import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BRN_CALENDAR, type BrnCalendarRef } from './brn-calendar-token';

@Component({
	selector: 'brn-calendar-inputs',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		@for (value of _calendar.submission(); track $index) {
			<input
				type="hidden"
				[attr.name]="_calendar.name()"
				[attr.form]="_calendar.form()"
				[attr.value]="value"
				[disabled]="_calendar.disabled()"
			/>
		}
	`,
})
export class BrnCalendarInputs<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;
}
