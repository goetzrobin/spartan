import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnFormControlInput } from '@spartan-ng/brain/form-control-next';
import { BRN_CALENDAR, type BrnCalendarRef } from './brn-calendar-token';

@Component({
	selector: 'brn-calendar-inputs',
	imports: [BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		@for (value of _calendar.submission(); track $index) {
			<input brnFormControlInput type="hidden" [attr.value]="value" />
		}
	`,
})
export class BrnCalendarInputs<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;
}
